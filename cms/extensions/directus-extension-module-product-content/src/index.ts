import { defineModule } from "@directus/extensions-sdk";
import ModuleComponent from "./module.vue";
import EditorComponent from "./editor.vue";
import MenuComponent from "./menu.vue";
import TemplatesComponent from "./templates.vue";

export default defineModule({
  id: "product-content",
  name: "产品页面",
  icon: "edit_note",
  routes: [
    { path: "", component: ModuleComponent },
    { path: "menu", component: MenuComponent },
    { path: "templates", component: TemplatesComponent },
    { path: ":id", component: EditorComponent },
  ],
});
