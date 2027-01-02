"""The 3D film of the switch ("AI mode on"), taken apart for the page: wireframe, clay and light, as the same camera sees them. Only reads from the film's own folder.
passes.py look OUT.jpg t,t..  |  passes.py film FOLDER part parts      (python 3.12 with moderngl)"""
import sys, os, math, time, subprocess, numpy as np, cv2
sys.dont_write_bytecode = True; FILM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../graphic-design/jobs/allsheba-ai-eng-l1-ai-mode-on-3d-film/source'); sys.path.insert(0, FILM); import mode as Q; from mode import GL, nz, lin
T0, T1, FPS, N = 4.4, 10.0, 24, 22
class Apart(Q.Film):
    def __init__(s):
        super().__init__(.5, 20); c = s.c; A = np.load(Q.D + '/geo.npz')['v']; P = np.round(np.c_[A[:, :3] * 2e4, A[:, 6]]).astype(np.int64); _, fi, ii = np.unique(P, axis=0, return_index=True, return_inverse=True); tri = ii.ravel()[:(s.i0 // 3) * 3].reshape(-1, 3); p = A[:, :3][fi]
        n = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]); l = np.linalg.norm(n, axis=1, keepdims=True); ok = l[:, 0] > 1e-12; tri, n = tri[ok], (n / np.maximum(l, 1e-12))[ok]; e = np.sort(np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1); f = np.tile(np.arange(len(tri)), 3); k = e[:, 0] * len(p) + e[:, 1]; o = np.argsort(k, kind='stable'); k, e, f = k[o], e[o], f[o]; first = np.r_[True, k[1:] != k[:-1]]; st = np.flatnonzero(first); cnt = np.diff(np.r_[st, len(k)])
        d = np.ones(len(st)); two = cnt == 2; d[two] = np.abs((n[f[st[two]]] * n[f[st[two] + 1]]).sum(1)); hard = (cnt == 1) | (d < math.cos(math.radians(24))); E = e[st]; L = np.linalg.norm(p[E[:, 0]] - p[E[:, 1]], axis=1); soft = ~hard & (d < .9999); print('edges', hard.sum(), soft.sum())
        V = A[fi].astype('f4'); b = c.buffer(V.tobytes()); s.ln = c.program(Q.VS.replace('gl_Position=VP*q;', 'gl_Position=VP*q;gl_Position.z-=.0005*gl_Position.w;'), '#version 330\nin vec3 wp,vn,lp;flat in int mt;uniform vec3 ink;out vec4 o;void main(){o=vec4(ink,1);}'); mk = lambda m: c.vertex_array(s.ln, [(b, '3f 3f 1f 1f', *[x for x in ('p', 'n', 'ob', 'ma') if x in s.ln])] if all(x in s.ln for x in ('n', 'ma')) else [(b, '3f 12x 1f 4x', 'p', 'ob')], index_buffer=c.buffer(E[m].astype('i4').tobytes()), index_element_size=4); s.hard, s.soft = mk(hard), mk(soft)
        fs = Q.FS; light = fs.replace('vec3 a=mc[mt];', 'vec3 a=vec3(.70);').replace('if(mt==10)a=', 'if(mt==99)a=').replace('if(mt==8)a=', 'if(mt==99)a=').replace('if(mt==14)', 'if(mt==99)').replace('if(gls>0.){', 'if(gls>9.){')
        i = fs.index('void main(){vec3 v='); clay = fs[:i] + 'void main(){vec3 v=normalize(cam-wp),n=normalize(vn);if(dot(n,v)<0.)n=-n;float va=sh(smA,mA,wp+LA*.010+n*.004),vb=sh(smB,mB,wp+LB*.010+n*.004);vec3 L=EA*max(dot(n,LA),0.)*va*1.05+EB*max(dot(n,LB),0.)*vb*1.5+vec3(.05,.052,.058);vec3 c=(mt==15?vec3(.34,.335,.335):vec3(.50,.485,.47))*L;float f=pow(1.-clamp(dot(n,v),0.,1.),4.);c+=vec3(.16)*f*va;o=vec4(c,1);}'
        base = s.pr; idx = s.va; A2 = None; s.ps = {}
        for name, src in (('light', light), ('clay', clay)): s.pr = c.program(Q.VS, src); s.ps[name] = (s.pr, None)
        s.pr = base
        raw = np.round(A * np.array([2e4] * 3 + [200] * 3 + [1, 1])).astype(np.int64); _, fi, ii = np.unique(np.ascontiguousarray(raw).view(np.dtype((np.void, 64))).ravel(), return_index=True, return_inverse=True); ib = c.buffer(ii.ravel().astype('i4').tobytes()); vb = c.buffer(A[fi].astype('f4').tobytes())
        for name in s.ps:
            pr = s.ps[name][0]; s.ps[name] = (pr, c.vertex_array(pr, [(vb, '3f 3f 1f 1f', 'p', 'n', 'ob', 'ma')], index_buffer=ib, index_element_size=4))
            for k_, v in dict(mc=[lin(Q.COL[k]) for k in Q.J['mat']], lpv=tuple(Q.PV[Q.IX['logo.0']]), uvm=(*Q.J['uv'], 0.), sA=(Q.B['left'], Q.B['right'], Q.B['cz'], Q.B['h'] / 2 * .83), sB=(Q.S['left'], Q.S['right'], Q.S['cz'], Q.S['h'] / 2 * .83), smA=0, smB=1, tex=2).items():
                if k_ in pr: pr[k_].value = v
        s.sum = {k: (lambda t: (t, c.framebuffer([t])))(c.texture((s.w, s.h), 4, dtype='f4')) for k in ('wire', 'clay', 'light')}
    def shots(s, t0):
        c = s.c; gold = .61803398875
        for _, fb in s.sum.values(): fb.use(); fb.clear()
        for i in range(N):
            j = (i + .5) / N; t = t0 + (j - .5) * .5 / FPS; k, k2, k3, k4 = (i * gold) % 1, (i * .7548776662) % 1, (i * .5698402910) % 1, (i * .3819660113) % 1; C = Q.camera(t); Y = Q.light(t); MM = Q.matrices(t).transpose(0, 2, 1); fw = nz(C['tgt'] - C['pos']); rt = nz(np.cross(fw, (0, 0, 1))); up = np.cross(rt, fw); eye = C['pos']; tx = 1 / math.tan(C['fov'] / 2); ty = tx * s.w / s.h; zn, zf = .2, 140.
            Vw = np.eye(4); Vw[:3, :3] = np.stack([rt, up, -fw]); Vw[:3, 3] = -Vw[:3, :3] @ eye; Pj = np.zeros((4, 4)); Pj[0, 0] = tx; Pj[1, 1] = ty; Pj[2, 2] = -(zf + zn) / (zf - zn); Pj[2, 3] = -2 * zf * zn / (zf - zn); Pj[3, 2] = -1; Pj[0, 2] = (k2 - .5) * 2 / s.w; Pj[1, 2] = (k3 - .5) * 2 / s.h; VP = Pj @ Vw
            e1 = nz(np.cross(Q.SUN, (0, 0, 1))); e2 = np.cross(Q.SUN, e1); a = 2 * math.pi * ((k + k4 * .37) % 1); r = math.sqrt((k2 + .5) % 1) * .20; LA = nz(Q.SUN + e1 * math.cos(a) * r + e2 * math.sin(a) * r); zc = ((i * .7071067812 + .31) % 1) * .97 + .03; an = 2 * math.pi * i * gold; q = math.sqrt(1 - zc * zc); LB = np.array([math.cos(an) * q, -zc, math.sin(an) * q]); ce, ra = Q.region(t); wr = lambda p, n, M: p[n].write(np.asarray(M, 'f4').tobytes())
            def ortho(l): a1 = nz(np.cross(l, (0, 0, 1))); a2 = np.cross(l, a1); m = np.eye(4); m[0, :3] = a1 / ra; m[1, :3] = a2 / ra; m[2, :3] = -l / 18.; m[:3, 3] = -m[:3, :3] @ ce; return m
            mA, mB = ortho(LA), ortho(LB); wr(s.dp, 'MM', MM)
            for fb, m in ((s.fA, mA), (s.fB, mB)): fb.use(); fb.clear(depth=1.); wr(s.dp, 'VP', m.T); s.vd.render(vertices=s.i0)
            s.tA.use(0); s.tB.use(1); s.tex.use(2); add = lambda name: (s.sum[name][1].use(), c.disable(GL.DEPTH_TEST), c.enable(GL.BLEND), setattr(c, 'blend_func', (GL.ONE, GL.ONE)), s.fb.color_attachments[0].use(0), s.qv.render(GL.TRIANGLE_STRIP, vertices=4), c.disable(GL.BLEND), c.enable(GL.DEPTH_TEST), s.tA.use(0))
            for name, (pr, va) in s.ps.items():
                s.fb.use(); s.fb.clear(0, 0, 0, 1); un = dict(cam=eye, LA=LA, LB=LB, EA=Q.ES, EB=Q.EK, dS=Y['dS'], dK=Y['dK'], wave=Y['wave'], knobs=(Q.knob_big(t), Q.knob_small(t), 0, 0), ring=Y['ring'], onB=Q.on_light(t), onS=Q.off_light(t), sweep=99., aiH=0., T=t, tidy=0.)
                for a_, m in dict(MM=MM, VP=VP.T, mA=mA.T, mB=mB.T).items():
                    if a_ in pr: wr(pr, a_, m)
                for k_, v in un.items():
                    if k_ in pr: pr[k_].value = tuple(map(float, v)) if np.ndim(v) else float(v)
                va.render(vertices=s.i0); va.render(vertices=6, first=s.nv - 6); add(name)
            s.fb.use(); s.fb.clear(0, 0, 0, 1); s.fb.color_mask = (False,) * 4; wr(s.dp, 'VP', VP.T); c.polygon_offset = 1.5, 4.; s.vd.render(vertices=s.i0); c.polygon_offset = 0., 0.; s.fb.color_mask = (True,) * 4; wr(s.ln, 'MM', MM); wr(s.ln, 'VP', VP.T); s.ln['ink'].value = (.105, .072, .034); s.soft.render(GL.LINES); s.ln['ink'].value = (1.5, 1.0, .46); s.hard.render(GL.LINES); add('wire'); c.finish()
        get = lambda n: np.frombuffer(s.sum[n][0].read(), np.float32).reshape(s.h, s.w, 4)[::-1, :, :3] / N; w = get('wire'); g = cv2.GaussianBlur(w, (0, 0), 5); w = w * 1.25 + g * .55 + np.array((.0042, .0056, .0105)); w = np.clip(1.055 * np.maximum(1 - np.exp(-w * 1.4), 1e-6) ** (1 / 2.4) - .055, 0, 1) * 255; return dict(wire=w[..., ::-1].astype(np.uint8), clay=Q.grade(get('clay'), 20., 1), light=Q.grade(get('light'), t0, 1))
if __name__ == '__main__':
    A = sys.argv[1:]; F = Apart(); n = round((T1 - T0) * FPS)
    if A[0] == 'look':
        o = []
        for t in map(float, A[2].split(',')): t1 = time.time(); r = F.shots(t); print(t, '%.2f s' % (time.time() - t1)); o.append(np.hstack([r['wire'], r['clay'], r['light']]))
        cv2.imwrite(A[1], np.vstack(o))
    else:
        os.makedirs(A[1], exist_ok=True); part, parts = int(A[2]), int(A[3])
        for i in range(part, n, parts):
            if os.path.exists(f'{A[1]}/light{i:03d}.png'): continue
            for k, im in F.shots(T0 + i / FPS).items(): cv2.imwrite(f'{A[1]}/{k}{i:03d}.png', im)
