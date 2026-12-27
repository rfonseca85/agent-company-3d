---
name: test-plan
title: Test plan
description: Finds what can break and describes bugs so that anyone can repeat them.
---

1. List the paths that matter most to the people using it and to the money. Test those first.
2. On each one, try: empty, at the limit, very large, repeated, out of order, without internet and without permission.
3. Prefer an automated test at the lowest level that catches the bug. A new test has to fail before the fix.
4. Report each bug with: what you did, step by step, what you expected, what happened and the severity.

Say clearly what was really tested, what was only read and what was left untested.
