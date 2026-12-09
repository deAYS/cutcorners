# Renders docs/demo.gif. Run by .github/workflows/demo.yml, or locally with `vhs demo.tape`.
# The hidden part commits examples/demo/before, then copies an agent's "finished" work on top.

Output docs/demo.gif

Require git
Require node

Set Shell "bash"
Set FontSize 18
Set Width 1200
Set Height 620
Set Padding 24
Set TypingSpeed 40ms

Hide
Type `export PS1='$ ' GIT_PAGER=cat && alias cutcorners="node $PWD/bin/cutcorners.js"`
Enter
Type `rm -rf /tmp/shop && cp -r examples/demo/before /tmp/shop && cd /tmp/shop && git init -q`
Enter
Type `git add -A && git -c user.name=demo -c user.email=demo@example.com commit -qm before`
Enter
Type `cp -r $OLDPWD/examples/demo/after/. . && clear`
Enter
Sleep 1s
Show

Type "git diff --stat"
Sleep 400ms
Enter
Sleep 2s
Type "cutcorners --diff"
Sleep 400ms
Enter
Sleep 6s
