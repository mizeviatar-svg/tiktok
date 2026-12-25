import chess,random,sys,time
random.seed(int(sys.argv[1])); end=time.time()+100
W=chess.WHITE;B=chess.BLACK
def solve(b,n):
    # all-check forced mate in n; returns list of (move, replies-tree) 
    out=[]
    for m in list(b.legal_moves):
        if not b.gives_check(m): continue
        b.push(m)
        if b.is_checkmate(): out.append((m,None))
        elif n>1:
            t={};ok=True
            rs=list(b.legal_moves)
            if len(rs)<=3:
                for r in rs:
                    b.push(r); s=solve(b,n-1); b.pop()
                    if not s: ok=False;break
                    t[r]=s
                if ok and rs: out.append((m,t))
        b.pop()
    return out
def lines(sol,pre=()):
    for m,t in sol:
        if t is None: yield pre+(m,)
        else:
            for r,s in t.items(): yield from lines(s,pre+(m,r))
seen=0
while time.time()<end:
    b=chess.Board(None)
    used=set()
    def put(sq,p,c):
        if sq in used: return
        used.add(sq); b.set_piece_at(sq,chess.Piece(p,c))
    f=random.choice([3,4,5]); 
    put(chess.square(f,random.choice([5,5,6])),1,W)
    ks=chess.square(random.choice([5,6,7]),random.choice([6,7,7])); put(ks,6,B)
    put(random.choice([chess.G1,chess.H1,chess.H2]),6,W)
    near=[s for s in chess.SQUARES if 0<chess.square_distance(s,ks)<=3 and chess.square_rank(s)>=3]
    put(random.choice(near),2,W)
    for p in random.sample([5,4,3,3,4],2): put(random.randrange(64),p,W)
    for p in random.sample([5,4,4,3,2],4): put(random.choice(near) if random.random()<.6 else random.randrange(64),p,B)
    for _ in range(3): put(random.choice([s for s in near if chess.square_rank(s) in(5,6)]),1,B)
    for s in (chess.F2,chess.G2,chess.H3,chess.B2): 
        if random.random()<.5: put(s,1,W)
    b.turn=W
    if not b.is_valid() or b.is_check(): continue
    if sum(1 for _ in b.pieces(1,W))<1: continue
    s=solve(b,3)
    if len(s)!=1: continue
    m,t=s[0]
    if b.piece_type_at(m.from_square)!=2 or t is None: continue
    for L in lines(s):
        if len(L)<5 or L[-1].promotion!=2 or L[1].to_square!=m.to_square: continue
        # black must be threatening mate in 1 (null move)
        c=b.copy(); c.push(chess.Move.null()); 
        th=0
        for x in c.legal_moves:
            c.push(x); th|=c.is_checkmate(); c.pop()
        print(int(th),len(t),b.fen(),b.variation_san(L)," pawnmoves",sum(b2 for b2 in [0]),flush=True)
        break
