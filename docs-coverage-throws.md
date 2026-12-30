# A top-level throw cannot be credited by V8

This applies to any repository in the family with a guard at module level, not only this one.

A guard written as

    const { AMBANG_PAGES } = load("assets/pages.js");
    if (!AMBANG_PAGES) throw new Error("assets/pages.js did not define AMBANG_PAGES");

runs, prints its message and exits 1 when the data is missing. The test that proves it can be
written and will pass. The coverage figure will still say the line never ran, because V8 records the
whole remainder of a module that aborted as count 0. Measured here on 29 December 2026, running
`tools/build-index.mjs` against a tree whose `assets/pages.js` defines no pages:

    fn ''      ranges [(0, 2284, 1), (773, 2283, 0)]
    fn 'walk'  ranges [(901, 2183, 0)]
    fn ''      ranges [(2222, 2281, 0)]

The throw sits at offset 710-773 and the aborted remainder starts at 773, so the range that covers
the throw is the one recorded as 0.

Moving the guard into a function does not help. The call is credited and the throw's own body is
still 0:

    fn ''       ranges [(0, 117, 1)]
    fn 'guard'  ranges [(0, 72, 1), (58, 71, 0)]

So the arm is not unreachable by a test; it is unmeasurable by the instrument. Writing it as a named
exclusion in `tools/coverage-unmeasurable.json` is the honest answer, and it records the reason and
the report for good. The gate prints every entry on every run and fails one whose range starts being
credited, so an exclusion cannot outlive its reason.

## A note on a case that ran twice

On 29 December 2026 the builder cases in `tools/builder-tests.mjs` were in the tree twice: a block
was re-applied to a file that already carried it, after a formatter pass. Every case ran twice, the
suite still said "both arms behave", and nothing anywhere said a case had been duplicated. It
inflates a suite quietly and it is worth knowing the shape: re-applying a patch to a file whose
formatting has just changed is how a block gets added twice without a conflict to warn you.

# A measurement that reports a pass it did not earn

Three separate faults found on 29 December 2026, in three places, all with the same shape: a number
that read as a pass because of how it was collected, not because the code was covered. Each has a
tell that would have caught it, and the tells are the useful part.

## A merge that kept the zero

The tell: a file at exactly 100% while its neighbours are short, and a test that provably reaches an
arm which still reads never ran. `tools/coverage.mjs` merged runs by taking the highest count for a
range's own key. V8 writes a block range only when execution diverged, so a block that ran in one run
kept the 0 written by a run that skipped it. The pages half also dropped every range the browser
wrote at 0, so the pages could never show a gap: 564 ranges were being discarded by one `if`.

## A scratch copy read as a fresh measurement

The tell: two different implementations of the same rule producing identical totals, which is too
neat to be true. The scratch copy crashed before writing its output, and the previous run's file was
read as the new one. Deleting the output before a run and failing when it is not there afterwards
turns that into a loud stop for one line.

## An echoed command read as its output

The tell: a quoted line that turns out to be inside the workflow's own `run:` block, printed before
the script ran. A line is output only after the echoed block, and for a record step the proof is the
point in the history file, not a line in a log.

The common sentence: when a measurement says a thing passed, ask what would have been different if it
had failed. If the answer is nothing, the measurement is the defect.

## Two more cases, in bayang's docs

The shape here is that a measurement says less than the code earned, so a report that looks like a
gap is a fault in the instrument. Two more cases live in
[bayang's page on the same subject](https://github.com/irvan-putra/bayang/blob/main/docs/a-measurement-that-reports-less-than-it-earned.md):
sahut's browser report counts blocks at zero while every range inside them ran, and bayang's kept
only the last test's slice before it merged a run's slices by location.

The page also records a case that was cut after a source check disproved it, which is the standard
to hold these to: a case in a document needs a repository, a file and a commit behind it, the same
way a sha in a comment needs to resolve.
