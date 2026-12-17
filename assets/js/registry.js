/* سجل بيانات الصفوف: ملف data/<الصف>.js يعرّف الصف، وملفات data/<الصف>-<النموذج>.js تضيف النماذج */
window.NAFS = {
  grades: [],
  register: function (grade) {
    grade.models = grade.models || [];
    var i = this.grades.findIndex(function (g) { return g.id === grade.id; });
    if (i >= 0) this.grades[i] = grade; else this.grades.push(grade);
  },
  addModel: function (gid, model) {
    var g = this.grades.find(function (x) { return x.id === gid; });
    if (g) g.models.push(model);
  }
};
