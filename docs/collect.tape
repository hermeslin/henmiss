# Records the collect prompts and a masked fake secret key. It buys nothing.
# Run `npm run build`, then `vhs docs/collect.tape`. See https://github.com/charmbracelet/vhs
Output docs/collect.gif
Set FontSize 18
Set Width 1200
Set Height 420
Set TypingSpeed 80ms

Type "npm -s start collect"
Enter
Sleep 3s
Type "159"
Sleep 500ms
Enter
Sleep 4s
Down
Sleep 1s
Down
Sleep 1s
Down
Sleep 1s
Enter
Sleep 1s
# Not a real key, and the tape never presses Enter after it
Type "edskThisIsNotARealSecretKey"
Sleep 3s
Ctrl+C
Sleep 1s
