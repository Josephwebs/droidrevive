#!/usr/bin/env node
import { Command } from "commander";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { AdbClient, AdbError } from "../adb/client.js";
import { inspectDevice } from "../diagnostics/inspector.js";
import { JsonStore } from "../core/store.js";
import type { Benchmark, DeviceReport, Profile, Snapshot } from "../core/types.js";
import { DroidReviveOrchestrator, formatBytes } from "../analysis/orchestrator.js";
import { SafeExecutor } from "../safety/executor.js";
import { scanLargeFiles } from "../storage/scanner.js";
import { analyzePrivacy } from "../privacy/analyzer.js";
import { benchmarkFromReport, compareBenchmarks } from "../benchmarks/benchmark.js";
import { recoveryGuide } from "../recovery/guide.js";
import { renderReport } from "../reports/markdown.js";
import { dataDir } from "../core/paths.js";
import { compileAction, compileRollback } from "../adb/operations.js";
import { debloatCatalog } from "../optimization/debloatCatalog.js";
import { findUnusedApps } from "../diagnostics/appUsage.js";
import { parsePackages } from "../diagnostics/parsers.js";
import { createPlanId } from "../safety/plan.js";

const program = new Command();
const adb = new AdbClient();
const store = new JsonStore();
const orchestrator = new DroidReviveOrchestrator();

program.name("droidrevive").description("Diagnóstico y optimización Android segura por ADB Wi-Fi").version("0.1.0").option("-s, --serial <serial>", "dispositivo ADB");
const serial = async () => (await adb.requireDevice(program.opts<{ serial?: string }>().serial)).serial;
const scan = async () => { const report = await inspectDevice(adb, await serial()); await store.save("reports", report.id, report); return report; };
const latestReport = async () => {
  const report = await store.latest<DeviceReport>("reports");
  return report?.disabledPackages !== undefined ? report : scan();
};
const profile = (value: string): Profile => { if (!["conservador", "equilibrado", "avanzado"].includes(value)) throw new Error("Perfil inválido"); return value as Profile; };
const printDiscovery = async () => {
  const available = await adb.mdnsAvailable();
  if (!available) throw new Error("El ADB instalado no tiene descubrimiento mDNS disponible");
  const services = await adb.discover();
  if (!services.length) console.log("No se encontraron Android por mDNS. Verifica misma Wi-Fi y Depuración inalámbrica encendida.");
  for (const service of services) {
    const purpose = service.type === "_adb-tls-pairing._tcp" ? "EMPAREJAR" : "CONECTAR";
    console.log(`${purpose}\t${service.endpoint}\t${service.name}`);
  }
  return services;
};

program.command("discover").description("Encuentra Android con Depuración inalámbrica en la red local").option("--connect", "conecta servicios ya emparejados").action(async (o) => {
  const services = await printDiscovery();
  if (o.connect) for (const service of services.filter((x) => x.type !== "_adb-tls-pairing._tcp")) console.log(await adb.connect(service.endpoint));
});

program.command("connect")
  .description("Detecta, empareja o conecta ADB por Wi-Fi")
  .option("--pair <host:puerto>", "endpoint de emparejamiento")
  .option("--code <codigo>", "código de 6 dígitos")
  .option("--connect <host:puerto>", "endpoint ADB de conexión")
  .option("--discover", "busca servicios ADB anunciados por mDNS")
  .option("--auto", "descubre, empareja con --code y conecta automáticamente")
  .action(async (o) => {
    console.log((await adb.version()).split("\n")[0]);
    if (o.auto) {
      let services = await printDiscovery();
      if (o.code) {
        const pairing = services.filter((x) => x.type === "_adb-tls-pairing._tcp");
        if (pairing.length !== 1) throw new Error("Abre 'Emparejar dispositivo con código' en Android y vuelve a intentar");
        console.log(await adb.pair(pairing[0]!.endpoint, o.code));
        await new Promise((resolve) => setTimeout(resolve, 800));
        services = await adb.discover();
      }
      const connectable = services.filter((x) => x.type !== "_adb-tls-pairing._tcp");
      for (const service of connectable) console.log(await adb.connect(service.endpoint));
    }
    if (o.pair) { if (!o.code) throw new Error("Falta --code"); console.log(await adb.pair(o.pair, o.code)); }
    if (o.connect) console.log(await adb.connect(o.connect));
    if (o.discover || (!o.pair && !o.connect && !o.auto)) await printDiscovery();
    const devices = await adb.devices();
    if (!devices.length) console.log("Sin dispositivos. Activa Depuración inalámbrica en Android 11+.");
    else devices.forEach((d) => console.log(`${d.serial}\t${d.state}\t${d.model ?? ""}`));
  });

program.command("scan").description("Ejecuta diagnóstico real de solo lectura").action(async () => {
  const r = await scan();
  console.log(`Diagnóstico guardado: ${r.id}`);
  console.log(`${r.manufacturer ?? "?"} ${r.model ?? "?"} · Android ${r.androidVersion ?? "?"} · libre ${formatBytes(r.storage.availableBytes)}`);
  if (r.notes.length) console.log(`Datos no disponibles: ${r.notes.join(", ")}`);
});

program.command("analyze").description("Genera recomendaciones verificables").option("-p, --profile <perfil>", "conservador|equilibrado|avanzado", "equilibrado").action(async (o) => {
  const r = await latestReport(); const items = orchestrator.analyze(r, profile(o.profile));
  if (!items.length) console.log("Sin recomendaciones aplicables.");
  items.forEach((x) => console.log(`[${x.risk}] ${x.title}\n  ${x.reason}\n  ${x.benefit}`));
});

program.command("apps").description("Detecta aplicaciones de usuario sin uso reciente; no elimina nada").action(async () => {
  const r = await latestReport();
  const systemPackages = new Set(parsePackages(await adb.shell(r.serial, ["pm", "list", "packages", "-s"])));
  const trueUserPackages = r.thirdPartyPackages.filter((name) => !systemPackages.has(name) && !name.startsWith("com.google.android."));
  const unused = await findUnusedApps(adb, r.serial, trueUserPackages);
  if (!unused.length) return console.log("No se detectaron apps de usuario en bucket restringido/sin uso.");
  console.log("Candidatas para desinstalar manualmente desde Ajustes o Play Store:");
  unused.forEach((app) => console.log(`- ${app.packageName}`));
  console.log("DroidRevive no las desinstaló ni borró sus datos.");
});

program.command("debloat").description("Lista o deshabilita módulos opcionales con rollback")
  .option("--group <grupos>", "grupos separados por coma")
  .option("--package <nombres...>", "paquetes exactos del catálogo")
  .option("--apply", "aplica la selección; sin esta opción solo muestra")
  .option("--yes", "confirma una selección explícita sin pregunta interactiva")
  .action(async (o) => {
    const r = await latestReport();
    let items = orchestrator.analyze(r, "avanzado").filter((x) => x.action?.kind === "disable_package");
    const groups = o.group ? new Set(String(o.group).split(",").map((x) => x.trim())) : undefined;
    const packages = o.package ? new Set<string>(o.package) : undefined;
    if (groups) items = items.filter((x) => {
      const name = x.action?.kind === "disable_package" ? x.action.packageName : "";
      return groups.has(debloatCatalog.find((entry) => entry.packageName === name)?.group ?? "");
    });
    if (packages) items = items.filter((x) => x.action?.kind === "disable_package" && packages.has(x.action.packageName));
    if (!items.length) throw new Error("La selección no contiene paquetes compatibles instalados");
    for (const item of items) {
      const action = item.action!;
      console.log(`\n[${item.risk}] ${item.title}`);
      console.log(`  ${item.reason}`);
      console.log(`  Comando: adb -s '${r.serial}' shell ${compileAction(action).join(" ")}`);
    }
    if (!o.apply) return console.log("\nVista previa: no se cambió el teléfono. Usa --group o --package junto con --apply.");
    if (!groups && !packages) throw new Error("Para aplicar debes seleccionar --group o --package; no se permite aplicar todo por accidente");
    if (!o.yes) {
      const rl = createInterface({ input: stdin, output: stdout });
      const answer = await rl.question(`Escribe DESHABILITAR ${items.length} para aceptar estos sacrificios: `); rl.close();
      if (answer !== `DESHABILITAR ${items.length}`) return console.log("Cancelado.");
    }
    const snapshot = await new SafeExecutor(adb, store).apply(r.serial, items);
    console.log(`Aplicado y verificado. Rollback: droidrevive rollback --snapshot ${snapshot.id}`);
  });

program.command("improve").description("Crea y aplica un plan unificado de fluidez y debloat reversible")
  .requiredOption("--groups <grupos>", "grupos de sacrificio separados por coma")
  .option("--animations <valor>", "keep|0.5|0", "0.5")
  .option("--dry-run", "muestra el plan sin cambiar el teléfono")
  .option("--yes", "confirma un plan seleccionado en otra interfaz")
  .option("--plan-id <sha256>", "identificador exacto devuelto por la vista previa")
  .action(async (o) => {
    const r = await scan();
    const groups = new Set(String(o.groups).split(",").map((x) => x.trim()).filter(Boolean));
    const validGroups = new Set(debloatCatalog.map((entry) => entry.group));
    if ([...groups].some((group) => !validGroups.has(group as never))) throw new Error("El plan contiene un grupo inválido");
    const animation = String(o.animations);
    if (!["keep", "0.5", "0"].includes(animation)) throw new Error("--animations debe ser keep, 0.5 o 0");
    let items = orchestrator.analyze(r, "avanzado").filter((item) => {
      if (item.action?.kind !== "disable_package") return false;
      const packageName = item.action.packageName;
      const group = debloatCatalog.find((entry) => entry.packageName === packageName)?.group;
      return group !== undefined && groups.has(group);
    });
    if (animation !== "keep") {
      const target = animation as "0" | "0.5";
      const scales = ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"] as const;
      for (const setting of scales) if (r.settings[setting] !== target) items.unshift({
        id: `improve.${setting}.${target}`, module: "Opciones de desarrollador", title: `${setting} → ${target}x`,
        reason: target === "0" ? "Elimina la animación visual para máxima respuesta percibida." : "Reduce la animación visual manteniendo transiciones.",
        evidence: [`Valor actual: ${r.settings[setting] ?? "no definido"}`], benefit: "Mejora la velocidad percibida; no aumenta CPU ni RAM.",
        risk: "bajo", reversible: true, perceivedOnly: true, minProfile: "avanzado", action: { kind: "set_animation_scale", setting, value: target }
      });
    }
    if (!items.length) return console.log("El teléfono ya cumple este plan; no hay cambios pendientes.");
    const planId = createPlanId(r.serial, items);
    console.log(`PLAN DE MEJORA · ${items.length} acciones reversibles`);
    console.log(`PLAN ID: ${planId}`);
    items.forEach((item, index) => console.log(`${index + 1}. [${item.risk}] ${item.title}\n   ${item.reason}\n   Comando: adb -s '${r.serial}' shell ${compileAction(item.action!).join(" ")}`));
    if (o.dryRun) return console.log("\nVISTA PREVIA: no se modificó el teléfono.");
    if (o.yes && (!/^[a-f0-9]{64}$/.test(String(o.planId ?? "")) || o.planId !== planId)) {
      throw new Error("El plan cambió desde la vista previa; vuelve a analizar y aprobar");
    }
    if (!o.yes) {
      const rl = createInterface({ input: stdin, output: stdout });
      const answer = await rl.question(`Escribe MEJORAR ${items.length} para aplicar el plan: `); rl.close();
      if (answer !== `MEJORAR ${items.length}`) return console.log("Cancelado.");
    }
    const snapshot = await new SafeExecutor(adb, store).apply(r.serial, items);
    console.log(`MEJORA APLICADA Y VERIFICADA\nRollback: droidrevive rollback --snapshot ${snapshot.id}`);
  });

program.command("optimize").description("Muestra o aplica acciones seguras")
  .option("-p, --profile <perfil>", "perfil", "equilibrado").option("--dry-run", "no aplica cambios").option("--yes", "confirma las acciones listadas")
  .action(async (o) => {
    const r = await latestReport(); const items = orchestrator.analyze(r, profile(o.profile)).filter((x) => x.action && x.action.kind !== "disable_package");
    if (!items.length) return console.log("No hay acciones para aplicar.");
    items.forEach((x, i) => console.log(`${i + 1}. [${x.risk}] ${x.title} · reversible`));
    if (o.dryRun) return console.log("Dry-run: no se modificó el teléfono.");
    if (!o.yes) {
      const rl = createInterface({ input: stdin, output: stdout });
      const answer = await rl.question(`Escribe APLICAR ${items.length} para continuar: `); rl.close();
      if (answer !== `APLICAR ${items.length}`) return console.log("Cancelado.");
    }
    const snapshot = await new SafeExecutor(adb, store).apply(r.serial, items);
    console.log(`Aplicado. Instantánea para rollback: ${snapshot.id}`);
  });

program.command("developer").description("Evalúa opciones de desarrollador").action(async () => {
  const r = await latestReport(); orchestrator.analyze(r, "equilibrado").filter((x) => x.module === "Opciones de desarrollador").forEach((x) => console.log(`${x.title}: ${x.benefit}`));
});

program.command("storage").description("Busca archivos grandes sin borrar").option("--min-mib <n>", "tamaño mínimo", "100").action(async (o) => {
  const files = await scanLargeFiles(adb, await serial(), Number(o.minMib));
  console.log(`Archivos encontrados: ${files.length}. No se borró nada.`);
  files.slice(0, 50).forEach((f) => console.log(`${formatBytes(f.bytes)}\t${f.protected ? "PROTEGIDO" : "REVISAR"}\t${f.path}`));
});

program.command("privacy").description("Revisa permisos sensibles de apps de usuario").action(async () => {
  const r = await latestReport(); const findings = await analyzePrivacy(adb, r.serial, r.thirdPartyPackages);
  if (!findings.length) console.log("Sin permisos sensibles concedidos entre las apps revisadas.");
  findings.forEach((f) => console.log(`${f.packageName}: ${f.grantedSensitivePermissions.join(", ")}`));
  console.log("No se revocó ningún permiso.");
});

program.command("benchmark").description("Captura métricas reales y compara con la captura anterior").action(async () => {
  const previous = await store.latest<Benchmark>("benchmarks"); const current = benchmarkFromReport(await scan());
  await store.save("benchmarks", current.id, current); console.log(`Benchmark guardado: ${current.id}`);
  if (previous?.serial === current.serial) console.log(JSON.stringify(compareBenchmarks(previous, current), null, 2));
  else console.log("Primera referencia para este dispositivo; aún no hay comparación.");
});

program.command("recovery").description("Muestra recuperación oficial; nunca evade bloqueos").action(async () => {
  const r = await store.latest<DeviceReport>("reports"); recoveryGuide(r).forEach((x) => console.log(`- ${x}`));
});

program.command("rollback").description("Revierte una instantánea").option("--snapshot <id>", "id de instantánea").option("--yes", "confirma las operaciones mostradas").action(async (o) => {
  const snap = o.snapshot ? await store.read<Snapshot>("snapshots", o.snapshot) : await store.latest<Snapshot>("snapshots");
  if (!snap) throw new Error("No hay instantáneas");
  const changes = [...snap.changes].reverse().filter((change) => change.applied);
  if (!changes.length) return console.log(`La instantánea ${snap.id} no tiene cambios pendientes de reversión.`);
  console.log(`REVERSIÓN · ${changes.length} operaciones en ${snap.serial}`);
  changes.forEach((change, index) => console.log(`${index + 1}. adb -s '${snap.serial}' shell ${compileRollback(change.action, change.before).join(" ")}`));
  if (!o.yes) {
    const rl = createInterface({ input: stdin, output: stdout });
    const answer = await rl.question(`Escribe REVERTIR ${changes.length} para continuar: `); rl.close();
    if (answer !== `REVERTIR ${changes.length}`) return console.log("Cancelado.");
  }
  await new SafeExecutor(adb, store).rollback(snap); console.log(`Reversión completada: ${snap.id}`);
});

program.command("report").description("Genera informe Markdown del último diagnóstico").option("-p, --profile <perfil>", "perfil", "equilibrado").action(async (o) => {
  const r = await latestReport(); const text = renderReport(r, orchestrator.analyze(r, profile(o.profile)));
  const target = path.join(dataDir, `informe-${r.id}.md`); await writeFile(target, text, "utf8"); console.log(target);
});

program.parseAsync().catch((error: unknown) => {
  const message = error instanceof AdbError ? `${error.message}${error.stderr ? `: ${error.stderr}` : ""}` : error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`); process.exitCode = 1;
});
