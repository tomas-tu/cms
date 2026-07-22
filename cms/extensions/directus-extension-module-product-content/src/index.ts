import {defineModule} from '@directus/extensions-sdk';
import ModuleComponent from './module.vue';

export default defineModule({
  id: 'product-content',
  name: '产品页面',
  icon: 'edit_note',
  routes: [{path: '', component: ModuleComponent}],
});
