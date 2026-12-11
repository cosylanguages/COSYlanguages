(function () {
  'use strict';

  function setup(root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-hub-tab]'));
    if (!tabs.length) return;
    var panels = tabs.map(function (tab) {
      return document.getElementById(tab.getAttribute('aria-controls'));
    }).filter(Boolean);
    if (panels.length !== tabs.length) return;

    var nav = root.querySelector('.hub-directory-tabs');
    if (nav) nav.hidden = false;

    function activate(id, focusTab) {
      var activeTab = null;
      tabs.forEach(function (tab) {
        var on = tab.getAttribute('aria-controls') === id;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        if (on) activeTab = tab;
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.id !== id;
      });
      if (focusTab && activeTab) activeTab.focus();
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activate(tab.getAttribute('aria-controls'), false);
      });
    });

    root.addEventListener('keydown', function (event) {
      var index = tabs.indexOf(document.activeElement);
      if (index === -1) return;
      var next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      activate(tabs[next].getAttribute('aria-controls'), true);
    });

    function showHash() {
      var id = window.location.hash.replace('#', '');
      var target = panels.some(function (panel) { return panel.id === id; }) ? id : null;
      activate(target || tabs[0].getAttribute('aria-controls'), false);
    }

    showHash();
    window.addEventListener('hashchange', showHash);
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-hub-directory]'), setup);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
