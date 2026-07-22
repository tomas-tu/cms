<template>
  <private-view title="产品页面">
    <template #headline><span>Content Studio</span></template>
    <template #actions>
      <v-button secondary @click="load"><v-icon name="refresh" left />刷新列表</v-button>
      <v-button @click="showCreate=true"><v-icon name="add" left />新增产品</v-button>
    </template>

    <div class="pc-module">
      <p class="pc-subtitle">管理产品介绍页面、多语言内容及发布状态</p>
      <v-notice v-if="error" type="danger">{{ error }}</v-notice>
      <div class="pc-card">
        <div v-if="loading" class="pc-loading"><v-progress-circular indeterminate /> 正在加载…</div>
        <table v-else>
          <thead><tr><th>产品</th><th>语言</th><th>状态</th><th>内容</th><th>编辑人</th><th>最后修改</th><th></th></tr></thead>
          <tbody>
            <tr v-for="row in rows" :key="row.translation.id">
              <td><strong>{{ row.translation.title || row.product.slug }}</strong><small>{{ row.product.slug }}</small></td>
              <td>{{ row.translation.languages_code === 'zh-Hans' ? '简体中文' : 'English' }}</td>
              <td><span class="pc-status" :class="row.translation.workflow_status || 'editing'">{{ statusLabel(row.translation.workflow_status) }}</span></td>
              <td>{{ row.translation.editor_html ? '已有保存内容' : '尚未编辑' }}</td>
              <td>{{ editors[row.translation.id] || '—' }}</td>
              <td>{{ formatDate(row.product.date_updated) }}</td>
              <td class="pc-action"><v-button small @click="edit(row.translation)">编辑内容</v-button></td>
            </tr>
            <tr v-if="!rows.length"><td colspan="7" class="pc-empty">暂无产品记录</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-if="showCreate" class="pc-modal" @click.self="showCreate=false">
      <div class="pc-modal-card">
        <header><div><h2>新增产品页面</h2><p>创建后将直接进入内容编辑</p></div><button @click="showCreate=false">×</button></header>
        <label><b>产品名称 <em>*</em></b><input v-model="createForm.name" placeholder="例如：Panda Sense Pro" /></label>
        <div class="pc-wiki-field">
          <b>Wiki 文档 <em>*</em></b>
          <div class="pc-mode-switch"><button type="button" :class="{active:createForm.wikiMode==='existing'}" @click="createForm.wikiMode='existing'">选择已有</button><button type="button" :class="{active:createForm.wikiMode==='custom'}" @click="createForm.wikiMode='custom'">新建自定义路径</button></div>
          <select v-if="createForm.wikiMode==='existing'" v-model="createForm.wikiDoc"><option value="" disabled>请选择页面所在的 Wiki 文档</option><option v-for="choice in wikiChoices" :key="choice.value" :value="choice.value">{{ choice.text }}</option></select>
          <input v-else v-model="createForm.customWikiDoc" placeholder="例如：panda-series/module/my-product" @input="createForm.customWikiDoc=normalizeWikiDoc(createForm.customWikiDoc)" />
          <small v-if="createForm.wikiMode==='existing'">使用 docs 中已经存在的页面路径</small>
          <small v-else>填写“分类路径/页面名称”，仅支持小写字母、数字、短横线和 /；系统会自动生成 Slug 和图片目录</small>
        </div>
        <fieldset><legend>创建语言 <em>*</em></legend><label><input v-model="createForm.zh" type="checkbox" /> 简体中文</label><label><input v-model="createForm.en" type="checkbox" /> English</label></fieldset>
        <v-notice v-if="createError" type="danger">{{ createError }}</v-notice>
        <footer><v-button secondary @click="showCreate=false">取消</v-button><v-button :loading="creating" @click="createProduct">创建并编辑</v-button></footer>
      </div>
    </div>
  </private-view>
</template>

<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import {useApi} from '@directus/extensions-sdk';

type Translation={id:string;languages_code:string;title:string;editor_html?:string;workflow_status?:string};
type Product={id:string;slug:string;status:string;date_updated?:string;translations:Translation[]};
const api=useApi();
const products=ref<Product[]>([]);const editors=ref<Record<string,string>>({});const loading=ref(false);const error=ref('');
const showCreate=ref(false);const creating=ref(false);const createError=ref('');const wikiChoices=ref<Array<{text:string;value:string}>>([]);
const createForm=ref({name:'',wikiMode:'existing' as 'existing'|'custom',wikiDoc:'',customWikiDoc:'',zh:true,en:true});
const rows=computed(()=>products.value.flatMap(product=>(product.translations||[]).map(translation=>({product,translation}))));
const labels:Record<string,string>={editing:'编辑中',draft:'草稿',pending_review:'待发布',approved:'审核通过',published:'已发布'};
const statusLabel=(value?:string)=>labels[value||'editing']||'编辑中';
const formatDate=(value?:string)=>value?new Date(value).toLocaleString('zh-CN'):'—';
async function load(){loading.value=true;error.value='';try{const [items,activity,field]=await Promise.all([api.get('/items/product_pages',{params:{fields:'id,slug,status,date_updated,translations.id,translations.languages_code,translations.title,translations.editor_html,translations.workflow_status',sort:'-date_updated'}}),api.get('/activity',{params:{'filter[collection][_eq]':'product_page_translations',fields:'item,user.first_name,user.last_name,user.email',sort:'-timestamp',limit:500}}),api.get('/fields/product_pages/wiki_doc')]);products.value=items.data.data||[];wikiChoices.value=field.data.data?.meta?.options?.choices||[];const map:Record<string,string>={};for(const entry of activity.data.data||[]){if(map[entry.item])continue;const user=entry.user;map[entry.item]=user?`${user.first_name||''}${user.last_name||''}`.trim()||user.email||'系统用户':'系统用户'}editors.value=map}catch(err:any){error.value=err?.response?.data?.errors?.[0]?.message||err?.message||'加载失败'}finally{loading.value=false}}
function normalizeWikiDoc(value:string){return value.trim().toLowerCase().replace(/\\/g,'/').replace(/\s+/g,'-').replace(/[^a-z0-9\-_/]/g,'').replace(/\/{2,}/g,'/').replace(/^\/+/, '')}
async function createProduct(){createError.value='';if(!createForm.value.name.trim()){createError.value='请填写产品名称';return}const wikiDoc=createForm.value.wikiMode==='custom'?normalizeWikiDoc(createForm.value.customWikiDoc):createForm.value.wikiDoc;if(!wikiDoc){createError.value=createForm.value.wikiMode==='custom'?'请填写自定义 Wiki 文档路径':'请选择 Wiki 文档';return}if(wikiDoc.split('/').filter(Boolean).length<2){createError.value='Wiki 文档路径至少包含一级分类和页面名称，例如 products/my-product';return}if(createForm.value.wikiMode==='custom'&&wikiChoices.value.some(choice=>choice.value===wikiDoc)){createError.value='该 Wiki 文档路径已经存在，请选择已有文档或更换路径';return}if(products.value.some(product=>(product as any).wiki_doc===wikiDoc)){createError.value='该 Wiki 文档已经创建过产品页面';return}if(!createForm.value.zh&&!createForm.value.en){createError.value='请至少选择一种语言';return}creating.value=true;try{const duplicate=await api.get('/items/product_pages',{params:{'filter[wiki_doc][_eq]':wikiDoc,fields:'id',limit:1}});if((duplicate.data.data||[]).length){createError.value='该 Wiki 文档已经创建过产品页面';return}const page=await api.post('/items/product_pages',{wiki_doc:wikiDoc,status:'draft',sidebar_position:1});const pageId=page.data.data.id;const languages=[...(createForm.value.zh?['zh-Hans']:[]),...(createForm.value.en?['en']:[])];let first:Translation|null=null;for(const language of languages){const result=await api.post('/items/product_page_translations',{product_pages_id:pageId,languages_code:language,title:createForm.value.name.trim(),introduction:'',specs:[],features:[],install_steps:[],workflow_status:'editing'});if(!first)first=result.data.data}showCreate.value=false;createForm.value={name:'',wikiMode:'existing',wikiDoc:'',customWikiDoc:'',zh:true,en:true};await load();if(first)edit(first)}catch(err:any){createError.value=err?.response?.data?.errors?.[0]?.message||err?.message||'创建失败'}finally{creating.value=false}}
function edit(item:Translation){const locale=item.languages_code==='en'?'en':'zh';window.open(`http://localhost:3000/${locale}/product-editor?id=${encodeURIComponent(item.id)}&lang=${encodeURIComponent(item.languages_code)}`,'_blank','noopener')}
onMounted(load);
</script>

<style>
.pc-module{padding:0 var(--content-padding) var(--content-padding)}.pc-subtitle{margin:0 0 22px;color:var(--theme--foreground-subdued)}.pc-card{overflow:auto;border:var(--theme--border-width) solid var(--theme--border-color);border-radius:var(--theme--border-radius);background:var(--theme--background)}.pc-card table{width:100%;border-collapse:collapse}.pc-card th,.pc-card td{padding:15px 18px;border-bottom:var(--theme--border-width) solid var(--theme--border-color);text-align:left;white-space:nowrap}.pc-card th{color:var(--theme--foreground-subdued);background:var(--theme--background-subdued);font-size:12px}.pc-card td{font-size:14px}.pc-card td strong,.pc-card td small{display:block}.pc-card td small{margin-top:4px;color:var(--theme--foreground-subdued)}.pc-action{text-align:right!important}.pc-status{display:inline-block;padding:4px 9px;border-radius:14px;font-size:12px}.pc-status.editing,.pc-status.draft{color:#666;background:#e8eaed}.pc-status.pending_review{color:#ad6c0c;background:#fff0d5}.pc-status.approved{color:#2567bd;background:#e3efff}.pc-status.published{color:#2b7c36;background:#e1f2e4}.pc-loading,.pc-empty{padding:35px!important;text-align:center!important;color:var(--theme--foreground-subdued)}.pc-modal{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:#0008}.pc-modal-card{width:min(560px,calc(100vw - 32px));padding:26px;border-radius:var(--theme--border-radius);background:var(--theme--background);box-shadow:0 20px 70px #0006}.pc-modal-card header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:22px}.pc-modal-card h2{margin:0;font-size:22px}.pc-modal-card header p{margin:5px 0;color:var(--theme--foreground-subdued)}.pc-modal-card header button{border:0;background:transparent;color:inherit;font-size:25px}.pc-modal-card>label,.pc-wiki-field{display:flex;flex-direction:column;gap:7px;margin:16px 0}.pc-modal-card>label b,.pc-wiki-field>b{font-weight:700}.pc-modal-card em{color:var(--theme--primary);font-style:normal}.pc-modal-card input,.pc-modal-card select{height:44px;padding:0 12px;border:var(--theme--border-width) solid var(--theme--border-color);border-radius:var(--theme--border-radius);background:var(--theme--background);color:var(--theme--foreground)}.pc-modal-card small{color:var(--theme--foreground-subdued);font-weight:400}.pc-mode-switch{display:flex;gap:6px}.pc-mode-switch button{padding:7px 12px;border:1px solid var(--theme--border-color);border-radius:6px;background:var(--theme--background-subdued);color:var(--theme--foreground-subdued);cursor:pointer}.pc-mode-switch button.active{border-color:var(--theme--primary);background:var(--theme--primary-background);color:var(--theme--primary);font-weight:700}.pc-modal-card fieldset{display:flex;gap:24px;margin:18px 0;padding:14px;border:var(--theme--border-width) solid var(--theme--border-color);border-radius:var(--theme--border-radius)}.pc-modal-card fieldset label{display:flex;align-items:center;gap:7px}.pc-modal-card fieldset input{width:17px;height:17px}.pc-modal-card legend{padding:0 6px;font-weight:700}.pc-modal-card footer{display:flex;justify-content:flex-end;gap:9px;margin-top:22px}.pc-modal-card footer .v-button:not(.secondary){color:#fff}
</style>
