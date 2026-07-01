import { createBossMoveApp } from './app';
import { createBossMoveCompositionRoot } from './composition-root';

const port = Number(process.env.PORT ?? 5174);
const app = createBossMoveApp(createBossMoveCompositionRoot());

app.listen(port, () => {
	console.log(`BossMove listening on http://localhost:${port}`);
});
