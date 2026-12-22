(function () {
  var base = '/sdk/character/';
  var modules = ['core', 'face', 'hair', 'hats', 'outfit', 'build', 'anim', 'roles'];
  modules.forEach(function (name) {
    document.write('<script src="' + base + name + '.js"><\/script>');
  });
})();