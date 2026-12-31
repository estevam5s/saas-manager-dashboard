import { auditar } from "../src/lib/auditoria";
auditar(process.env.ALVO as string).then((r) => console.log(JSON.stringify(r)), (e) => { console.error(String(e)); process.exit(1); });
