#!/bin/sh
# Pictures of every place one can stand at, on this computer: out/shots/sheet.jpg
cd "$(dirname "$0")/.." || exit 1
GODOT="${GODOT:-$HOME/Development/godot-tools/Godot.app/Contents/MacOS/Godot}"
mkdir -p out/shots
"$GODOT" --headless --path godot --import 2>&1 | grep -E "ERROR|SCRIPT" 
"$GODOT" --path godot --xr-mode off -- --shots="$PWD/out/shots" 2>&1 | grep -E "ERROR|at:|\[[0-9]\]|TBG"
node -e "
const s=require('sharp');(async()=>{const c=[];for(let i=0;i<4;i++)c.push({input:await s('out/shots/place'+i+'.png').resize(900,900).toBuffer(),left:(i%2)*900,top:(i>>1)*900});await s({create:{width:1800,height:1800,channels:3,background:'#000'}}).composite(c).jpeg({quality:88}).toFile('out/shots/sheet.jpg')})()"
