# run.sh modul h hi lo tex spp light ex
set -e;m=$1;python3 kit.py mc $m $2 $3;python3 kit.py dec $m $4;python3 kit.py uv $m;python3 kit.py tex $m $5;python3 kit.py bake $m $6 $7;python3 kit.py comp $m $8
