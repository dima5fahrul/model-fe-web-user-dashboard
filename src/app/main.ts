import { theme } from "../shared/theme/theme.svelte";
theme.applyStoredTheme();
import "./index.css";
import { bootstrap } from "./bootstrap";

export default bootstrap(document.getElementById("root")!);
