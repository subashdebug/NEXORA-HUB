// The list of pages. Each app file calls registerApp() with:
//   id: short unique name (used in the address)
//   name: shown in the sidebar
//   group: section in the sidebar
//   icon: an emoji
//   mount(el): draws the page inside el. May return a function that runs when the user leaves the page.
window.APPS = [];
window.GROUP_ORDER = ['Home', 'Work', 'Study', 'Personal', 'Settings'];

function registerApp(app) {
  APPS.push(app);
}
