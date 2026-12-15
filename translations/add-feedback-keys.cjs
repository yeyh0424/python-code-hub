"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const file = path.join(root, "static/js/i18n.js");
const locales = ["zh-CN", "zh-TW", "ja", "es", "en"];
const additions = {
  "feedback.open": ["反馈", "意見回饋", "フィードバック", "Comentarios", "Feedback"],
  "feedback.openTitle": ["发送反馈或建议", "傳送意見回饋或建議", "フィードバックや提案を送る", "Enviar comentarios o sugerencias", "Send feedback or suggestions"],
  "feedback.title": ["发送反馈", "傳送意見回饋", "フィードバックを送る", "Enviar comentarios", "Send feedback"],
  "feedback.desc": ["遇到问题、想提新功能，或发现代码库内容有误？欢迎告诉我们。", "遇到問題、想提新功能，或發現程式碼庫內容有誤？歡迎告訴我們。", "問題の報告、機能の提案、コード内容の誤りの指摘などをお寄せください。", "¿Encontraste un problema, tienes una idea o viste un error en la biblioteca? Cuéntanoslo.", "Found a problem, have an idea, or spotted an error in the library? Let us know."],
  "feedback.categoryLabel": ["反馈类型", "意見回饋類型", "種類", "Tipo de comentario", "Feedback type"],
  "feedback.categoryBug": ["问题反馈", "問題回報", "不具合報告", "Problema", "Bug report"],
  "feedback.categoryFeature": ["功能建议", "功能建議", "機能提案", "Sugerencia", "Feature request"],
  "feedback.categoryContent": ["内容纠错", "內容糾錯", "内容の訂正", "Corrección de contenido", "Content correction"],
  "feedback.categoryOther": ["其他", "其他", "その他", "Otro", "Other"],
  "feedback.nameLabel": ["称呼（选填）", "稱呼（選填）", "お名前（任意）", "Nombre (opcional)", "Name (optional)"],
  "feedback.namePlaceholder": ["如何称呼你", "如何稱呼你", "お名前", "¿Cómo te llamamos?", "How should we address you?"],
  "feedback.emailLabel": ["邮箱（选填）", "電子郵件（選填）", "メールアドレス（任意）", "Correo (opcional)", "Email (optional)"],
  "feedback.emailPlaceholder": ["方便我们回复你", "方便我們回覆你", "返信先のメールアドレス", "Para poder responderte", "Where we can reply"],
  "feedback.messageLabel": ["反馈内容", "意見內容", "フィードバック内容", "Comentario", "Feedback"],
  "feedback.messagePlaceholder": ["请尽量描述清楚问题或建议…", "請盡量描述清楚問題或建議…", "問題や提案をできるだけ詳しくお書きください…", "Describe el problema o la sugerencia con el mayor detalle posible…", "Describe the problem or suggestion in as much detail as you can…"],
  "feedback.counter": ["{count} / 2000 字", "{count} / 2000 字", "{count} / 2000 文字", "{count} / 2000 caracteres", "{count} / 2000 characters"],
  "feedback.privacyHint": ["邮箱仅用于回复，不会公开展示；提交记录会包含当前页面地址。", "電子郵件僅用於回覆，不會公開展示；提交記錄會包含目前頁面網址。", "メールアドレスは返信のみに使用し、公開されません。現在のページ URL も記録されます。", "El correo solo se usa para responderte y nunca se muestra públicamente. También se registra la URL de la página actual.", "Email is only used to reply and is never shown publicly. The current page URL is recorded too."],
  "feedback.submit": ["提交反馈", "傳送意見回饋", "送信する", "Enviar comentarios", "Send feedback"],
  "feedback.sending": ["提交中…", "傳送中…", "送信中…", "Enviando…", "Sending…"],
  "feedback.success": ["反馈已提交，感谢你的建议！", "意見回饋已送出，感謝你的建議！", "フィードバックを送信しました。ありがとうございます！", "¡Comentarios enviados! Gracias por tu sugerencia.", "Feedback sent. Thank you for your suggestion!"],
  "feedback.messageRequired": ["请先填写反馈内容。", "請先填寫意見內容。", "フィードバック内容を入力してください。", "Escribe tu comentario primero.", "Please enter your feedback first."],

  "admin.tabs.feedback": ["用户反馈", "使用者意見回饋", "フィードバック", "Comentarios", "Feedback"],
  "admin.feedback.searchPlaceholder": ["搜索反馈内容、称呼或邮箱…", "搜尋意見回饋內容、稱呼或電子郵件…", "内容・名前・メールアドレスで検索…", "Buscar en comentarios, nombres o correos…", "Search feedback, names, or emails…"],
  "admin.feedback.searchAria": ["搜索用户反馈", "搜尋使用者意見回饋", "フィードバックを検索", "Buscar comentarios", "Search feedback"],
  "admin.feedback.statusAria": ["按处理状态筛选", "依處理狀態篩選", "対応状況で絞り込む", "Filtrar por estado", "Filter by status"],
  "admin.feedback.statusAll": ["全部状态", "全部狀態", "すべての状態", "Todos los estados", "All statuses"],
  "admin.feedback.statusOpen": ["待处理", "待處理", "未対応", "Pendientes", "Open"],
  "admin.feedback.statusResolved": ["已处理", "已處理", "対応済み", "Resueltos", "Resolved"],
  "admin.feedback.count": ["共 {total} 条反馈", "共 {total} 則意見回饋", "フィードバック {total} 件", "{total} comentarios", "{total} feedback items"],
  "admin.feedback.empty": ["没有符合条件的反馈", "沒有符合條件的意見回饋", "条件に一致するフィードバックはありません。", "No hay comentarios que coincidan.", "No matching feedback."],
  "admin.feedback.colMessage": ["反馈内容", "意見內容", "内容", "Comentario", "Feedback"],
  "admin.feedback.colUser": ["提交者", "提交者", "送信者", "Remitente", "Submitted by"],
  "admin.feedback.colCategory": ["类型", "類型", "種類", "Tipo", "Type"],
  "admin.feedback.colStatus": ["状态", "狀態", "状態", "Estado", "Status"],
  "admin.feedback.colTime": ["时间", "時間", "日時", "Hora", "Time"],
  "admin.feedback.colActions": ["操作", "操作", "操作", "Acciones", "Actions"],
  "admin.feedback.anonymous": ["匿名用户", "匿名使用者", "匿名ユーザー", "Usuario anónimo", "Anonymous user"],
  "admin.feedback.resolve": ["标记已处理", "標記為已處理", "対応済みにする", "Marcar como resuelto", "Mark resolved"],
  "admin.feedback.reopen": ["重新打开", "重新開啟", "未対応に戻す", "Reabrir", "Reopen"],
  "admin.feedback.delete": ["删除", "刪除", "削除", "Eliminar", "Delete"],
  "admin.feedback.deleteConfirm": ["永久删除这条反馈？", "永久刪除這則意見回饋？", "このフィードバックを完全に削除しますか？", "¿Eliminar permanentemente este comentario?", "Permanently delete this feedback?"],
  "admin.feedback.deleted": ["反馈已删除", "意見回饋已刪除", "フィードバックを削除しました", "Comentario eliminado", "Feedback deleted"],
  "admin.feedback.resolvedDone": ["反馈已标记为已处理", "意見回饋已標記為已處理", "対応済みにしました", "Comentario marcado como resuelto", "Feedback marked as resolved"],
  "admin.feedback.reopenedDone": ["反馈已重新打开", "意見回饋已重新開啟", "未対応に戻しました", "Comentario reabierto", "Feedback reopened"],
  "admin.feedback.pageLabel": ["来源页面", "來源頁面", "送信元ページ", "Página de origen", "Source page"],
  "admin.overview.feedbackOpen": ["待处理反馈", "待處理意見回饋", "未対応のフィードバック", "Comentarios pendientes", "Open feedback"],
  "admin.overview.feedback": ["用户反馈", "使用者意見回饋", "フィードバック", "Comentarios", "Feedback"],
  "admin.action.feedbackStatus": ["修改反馈状态", "修改意見回饋狀態", "フィードバックの状態を変更", "Cambiar estado del comentario", "Change feedback status"],
  "admin.action.feedbackDelete": ["删除反馈", "刪除意見回饋", "フィードバックを削除", "Eliminar comentario", "Delete feedback"],
};

const source = fs.readFileSync(file, "utf8");
const marker = "const MESSAGES = ";
const start = source.indexOf(marker);
const end = source.indexOf("function normalizeLanguage", start);
if (start < 0 || end < 0) throw new Error("MESSAGES block not found");
const literal = source.slice(start + marker.length, end).trim().replace(/;\s*$/, "");
const messages = vm.runInNewContext("(" + literal + ")", {});

for (const [key, values] of Object.entries(additions)) {
  locales.forEach((code, index) => {
    messages[code][key] = values[index];
  });
}

const ordered = {};
for (const code of locales) ordered[code] = messages[code];
const replacement = marker + JSON.stringify(ordered, null, 2) + ";\n\n  ";
fs.writeFileSync(file, source.slice(0, start) + replacement + source.slice(end), "utf8");

for (const code of ["ja", "es"]) {
  const jsonPath = path.join(root, "translations", code + ".json");
  const pack = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const index = locales.indexOf(code);
  for (const [key, values] of Object.entries(additions)) {
    pack.messages[key] = values[index];
  }
  fs.writeFileSync(jsonPath, JSON.stringify(pack, null, 2) + "\n", "utf8");
}

const total = Object.keys(ordered["zh-CN"]).length;
console.log("added", Object.keys(additions).length, "keys; total", total);