import sys, time; from act import *
sc = setup(540, 960, 24, 3); t0 = time.time(); mom, son = Quad('cmom', 1, 1, 3, 1, 0.), Quad('cson', 1, 1.07, 8, -1, .5); print('build', time.time() - t0)
world((1, .86, .7), .6); area((-2.5, -4, 3.2), (0, 0, .9), 2, 190, (1, .9, .78)); area((2.2, 3, 2.6), (0, 0, 1.2), .6, 300, (1, .7, .4)); area((-2, 3, 2.6), (0, 0, 1.2), .6, 160, (1, .7, .4))
Mesh('fl', [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)], mat('fl', (.4, .33, .26)))
for t in map(float, sys.argv[1].split(',')):
    t0 = time.time(); d = act(t, mom, son); t1 = time.time(); camera((0, -d - 6.0, .95), (0, -d, 1.12), 27); render(f'/home/user/-/momson_real/output/_t{t}.png'); print(t, 'pose', t1 - t0, 'render', time.time() - t1)
