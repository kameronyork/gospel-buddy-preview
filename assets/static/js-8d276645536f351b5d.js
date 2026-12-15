
(function () {
  const engine = window.ScriptureTextEngine;

  const fields = {
    text: 'Verse text',
    overall_book: 'Overall book',
    book: 'Book'
  };

  const conditions = {
    contains: 'Contains phrase',
    notContains: 'Does not contain phrase',
    starts: 'Begins with',
    ends: 'Ends with',
    equals: 'Equals',
    notEquals: 'Does not equal',
    allWords: 'Contains all words',
    anyWords: 'Contains any words',
    wildcard: 'Matches wildcard words'
  };

  function limitOptions(existing, allowed) {
    Object.keys(existing).forEach(function (name) {
      delete existing[name];
    });

    Object.assign(existing, allowed);
  }

  limitOptions(engine.fields, fields);
  limitOptions(engine.textOps, conditions);

  // Book fields previously defaulted to Equals.
  // Use Contains phrase now that Equals has been removed.
  document.getElementById('scriptureFilters')
    .addEventListener('change', function (event) {
      const row = event.target.closest('.gb-scripture-rule');
      if (!row) return;

      const condition = row.querySelector('select[id^="scriptureOp"]');

      if (condition && !condition.value) {
        condition.value = 'contains';
      }
    });
})();
