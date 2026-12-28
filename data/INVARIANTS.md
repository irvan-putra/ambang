# What is claimed of `data/twin-house.json`

The worked example draws the twin house from numbers copied out of
[recipe-for-buildings](https://github.com/cyharyanto/recipe-for-buildings). The page's claim is
that nothing here is measured from that repository's solids, so a number here is only as good as
the place it was copied from. These are the rules that claim rests on, and they are checked, not
just written: patuh runs them as the `ambang-twin-house` subject of `tools/data_invariants.py`
(patuh, issue #17).

1. **The file says what it read.** `read` names the repository, the commit and the date. A
   snapshot of somebody else's numbers without a commit cannot be re-read, and "copied" turns
   into "remembered".
2. **Every fact is sourced to a line.** Each fact under `facts` carries a `source` naming a file
   and a line (`#L<n>`), so a reader can go and check it. A number with no line is a number a
   reader has to take on trust.
3. **Every fact says what it is and what it is in.** Each carries `what` in plain words and, for
   a number, a `unit`.
4. **A value is a number or a yes/no fact, never a string.** A string sorts and averages wrong
   without failing, and the page draws from these values. A yes/no fact carries no unit, because
   a unit on `true` is a number that was never one.

Run against the file as it stands on 28 December 2026, all four hold. Check them with:

```
python3 tools/data_invariants.py --subject ambang-twin-house --path path/to/twin-house.json
```

from a patuh checkout. A change that breaks one is refused with the fact named and the value
that broke it, not a bare assertion.
