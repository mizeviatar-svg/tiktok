"""Checks that the game shown in the film is legal and that its claims hold."""
import chess
FEN="1b4br/pp4pk/1q3P1p/5P2/4N3/8/PP3PP1/6KR w - - 0 1"
def mates(b): 
    r=[]
    for m in list(b.legal_moves):
        s=b.san(m)
        if s.endswith('#'): r.append(s)
    return r
b=chess.Board(FEN); assert b.is_valid(), b.status(); print(b)
b.push_san("f7"); c=b.copy(); c.push(chess.Move.null()); print("after f7 white threatens",mates(c))
b.push_san("Qd8"); c=b.copy(); c.push(chess.Move.null()); print("Qd8 threatens",mates(c)); print("white mates in 1 now:",mates(b))
b.push_san("Ng5+"); print("replies to Ng5+:",[b.san(m) for m in b.legal_moves])
b.push_san("Qxg5"); print("white mates now:",mates(b))
q=b.copy(); q.push_san("f8=Q"); print("f8=Q allows black",mates(q))
b.push_san("f8=N#"); assert b.is_checkmate(); print(b)
