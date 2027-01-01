/* What the system starts with, once. After that it lives in Aviv's sheet and he edits it there. The content itself comes from the method, so there is one source for everything. */
(function (root) {
  const M = () => typeof module != 'undefined' ? require('./method.js') : root.M;
  const api = { templates: () => M().templates(), library: () => M().library() };
  if (typeof module != 'undefined') module.exports = api; else root.DATA = api;
})(this);
