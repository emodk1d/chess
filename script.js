// Простая реализация шахмат на обычных массивах и функциях.
const boardElement = document.getElementById('board');
const pieces = {wk:'♔',wq:'♕',wr:'♖',wb:'♗',wn:'♘',wp:'♙',bk:'♚',bq:'♛',br:'♜',bb:'♝',bn:'♞',bp:'♟'};
let board, turn, selected, options, castle, history, moveList, lastMove, flipped, finished;

function startGame() {
  board = [
    ['br','bn','bb','bq','bk','bb','bn','br'],
    ['bp','bp','bp','bp','bp','bp','bp','bp'],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    ['wp','wp','wp','wp','wp','wp','wp','wp'],
    ['wr','wn','wb','wq','wk','wb','wn','wr']
  ];
  turn='w'; selected=null; options=[]; lastMove=null; flipped=false; finished=false;
  castle={wK:true,wQ:true,bK:true,bQ:true}; history=[]; moveList=[];
  updateStatus(); drawBoard(); drawHistory();
}
function copyBoard(oldBoard) { return oldBoard.map(row=>row.slice()); }
function copyCastle(old) { return {wK:old.wK,wQ:old.wQ,bK:old.bK,bQ:old.bQ}; }
function inside(r,c) { return r>=0 && r<8 && c>=0 && c<8; }
function side(piece) { return piece ? piece[0] : null; }
function findKing(pos,who) {
  for(let r=0;r<8;r++) for(let c=0;c<8;c++) if(pos[r][c]===who+'k') return [r,c];
  return null;
}
function attacked(pos,r,c,by) {
  // Пешки атакуют по диагонали.
  const pawnRow=r+(by==='w'?1:-1);
  for(const dc of [-1,1]) if(inside(pawnRow,c+dc)&&pos[pawnRow][c+dc]===by+'p') return true;
  const knight=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  for(const [dr,dc] of knight) if(inside(r+dr,c+dc)&&pos[r+dr][c+dc]===by+'n') return true;
  for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++)
    if((dr||dc)&&inside(r+dr,c+dc)&&pos[r+dr][c+dc]===by+'k') return true;
  const lines=[[-1,0,'rq'],[1,0,'rq'],[0,-1,'rq'],[0,1,'rq'],[-1,-1,'bq'],[-1,1,'bq'],[1,-1,'bq'],[1,1,'bq']];
  for(const [dr,dc,types] of lines) {
    let rr=r+dr,cc=c+dc;
    while(inside(rr,cc)) {
      const p=pos[rr][cc];
      if(p) { if(side(p)===by&&types.includes(p[1])) return true; break; }
      rr+=dr;cc+=dc;
    }
  }
  return false;
}
function inCheck(pos,who) {
  const king=findKing(pos,who);
  if(!king) return true;
  return attacked(pos,king[0],king[1],who==='w'?'b':'w');
}
function addStep(pos,list,who,r,c) {
  if(!inside(r,c)) return false;
  const target=pos[r][c];
  if(!target) { list.push([r,c]); return true; }
  if(side(target)!==who&&target[1]!=='k') list.push([r,c]);
  return false;
}
function possibleMoves(pos,r,c,rights) {
  const piece=pos[r][c];
  if(!piece) return [];
  const who=piece[0],type=piece[1],list=[];
  if(type==='p') {
    const dir=who==='w'?-1:1,start=who==='w'?6:1;
    if(inside(r+dir,c)&&!pos[r+dir][c]) {
      list.push([r+dir,c]);
      if(r===start&&!pos[r+2*dir][c]) list.push([r+2*dir,c]);
    }
    for(const dc of [-1,1]) {
      const rr=r+dir,cc=c+dc;
      if(inside(rr,cc)&&pos[rr][cc]&&side(pos[rr][cc])!==who&&pos[rr][cc][1]!=='k') list.push([rr,cc]);
    }
  } else if(type==='n') {
    const jumps=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for(const [dr,dc] of jumps) addStep(pos,list,who,r+dr,c+dc);
  } else if(type==='k') {
    for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) if(dr||dc) addStep(pos,list,who,r+dr,c+dc);
    // Короткая и длинная рокировка.
    const home=who==='w'?7:0,enemy=who==='w'?'b':'w';
    if(r===home&&c===4&&!inCheck(pos,who)) {
      if(rights[who+'K']&&pos[home][7]===who+'r'&&!pos[home][5]&&!pos[home][6]&&
         !attacked(pos,home,5,enemy)&&!attacked(pos,home,6,enemy)) list.push([home,6]);
      if(rights[who+'Q']&&pos[home][0]===who+'r'&&!pos[home][1]&&!pos[home][2]&&!pos[home][3]&&
         !attacked(pos,home,3,enemy)&&!attacked(pos,home,2,enemy)) list.push([home,2]);
    }
  } else {
    const directions=[];
    if(type==='r'||type==='q') directions.push([-1,0],[1,0],[0,-1],[0,1]);
    if(type==='b'||type==='q') directions.push([-1,-1],[-1,1],[1,-1],[1,1]);
    for(const [dr,dc] of directions) {
      let rr=r+dr,cc=c+dc;
      while(inside(rr,cc)) { if(!addStep(pos,list,who,rr,cc)) break; rr+=dr;cc+=dc; }
    }
  }
  return list;
}
function legalMoves(pos,r,c,rights) {
  const piece=pos[r][c];
  if(!piece) return [];
  return possibleMoves(pos,r,c,rights).filter(([rr,cc])=>{
    const test=copyBoard(pos);
    test[rr][cc]=test[r][c];test[r][c]=null;
    if(piece[1]==='k'&&Math.abs(cc-c)===2) {
      if(cc===6) { test[r][5]=test[r][7];test[r][7]=null; }
      else { test[r][3]=test[r][0];test[r][0]=null; }
    }
    return !inCheck(test,piece[0]);
  });
}
function hasAnyMove(pos,who) {
  for(let r=0;r<8;r++) for(let c=0;c<8;c++)
    if(side(pos[r][c])===who&&legalMoves(pos,r,c,castle).length) return true;
  return false;
}
function saveState() {
  history.push({board:copyBoard(board),turn:turn,castle:copyCastle(castle),lastMove:lastMove,moveList:moveList.slice()});
}
function updateCastle(piece,fromR,fromC,captured,toR,toC) {
  if(piece==='wk'){castle.wK=false;castle.wQ=false;}
  if(piece==='bk'){castle.bK=false;castle.bQ=false;}
  if(piece==='wr'&&fromR===7&&fromC===7) castle.wK=false;
  if(piece==='wr'&&fromR===7&&fromC===0) castle.wQ=false;
  if(piece==='br'&&fromR===0&&fromC===7) castle.bK=false;
  if(piece==='br'&&fromR===0&&fromC===0) castle.bQ=false;
  if(captured==='wr'&&toR===7&&toC===7) castle.wK=false;
  if(captured==='wr'&&toR===7&&toC===0) castle.wQ=false;
  if(captured==='br'&&toR===0&&toC===7) castle.bK=false;
  if(captured==='br'&&toR===0&&toC===0) castle.bQ=false;
}
function nameSquare(r,c){return 'abcdefgh'[c]+(8-r);}
function playMove(fromR,fromC,toR,toC) {
  saveState();
  const piece=board[fromR][fromC],captured=board[toR][toC];
  updateCastle(piece,fromR,fromC,captured,toR,toC);
  board[toR][toC]=piece;board[fromR][fromC]=null;
  let note=nameSquare(fromR,fromC)+'–'+nameSquare(toR,toC);
  if(piece[1]==='k'&&Math.abs(toC-fromC)===2) {
    if(toC===6){board[toR][5]=board[toR][7];board[toR][7]=null;note='O-O';}
    else{board[toR][3]=board[toR][0];board[toR][0]=null;note='O-O-O';}
  }
  if(piece[1]==='p'&&(toR===0||toR===7)){board[toR][toC]=turn+'q';note+='=Ф';}
  lastMove={from:[fromR,fromC],to:[toR,toC]};
  moveList.push({side:turn,text:note});
  turn=turn==='w'?'b':'w';selected=null;options=[];
  updateStatus();drawBoard();drawHistory();
}
function updateStatus() {
  const check=inCheck(board,turn),canMove=hasAnyMove(board,turn);
  finished=!canMove;
  let title,text,symbol;
  if(!canMove&&check){title='Мат';text='Победили '+(turn==='w'?'чёрные':'белые')+'.';symbol='♛';}
  else if(!canMove){title='Пат';text='Ничья. У игрока нет допустимых ходов.';symbol='½';}
  else if(check){title='Шах';text='Король под атакой. Нужно убрать шах.';symbol='!';}
  else{title='Ход '+(turn==='w'?'белых':'чёрных');text='Выберите фигуру, чтобы сделать ход.';symbol=turn==='w'?'♙':'♟';}

  document.getElementById('turn').textContent=title;
  document.getElementById('status').textContent=text;
  document.getElementById('status-icon').textContent=symbol;
  document.getElementById('white-state').textContent=turn==='w'?(check?'Король под шахом':'Ваш ход'):'Ожидают хода';
  document.getElementById('black-state').textContent=turn==='b'?(check?'Король под шахом':'Ваш ход'):'Ожидают хода';
  document.getElementById('white-indicator').classList.toggle('active',turn==='w'&&!finished);
  document.getElementById('black-indicator').classList.toggle('active',turn==='b'&&!finished);
}

function drawBoard() {
  boardElement.innerHTML='';
  const king=inCheck(board,turn)?findKing(board,turn):null;
  for(let vr=0;vr<8;vr++) for(let vc=0;vc<8;vc++) {
    const r=flipped?7-vr:vr,c=flipped?7-vc:vc;
    const cell=document.createElement('button');cell.type='button';
    cell.className='square '+((r+c)%2===0?'light':'dark');
    if(selected&&selected[0]===r&&selected[1]===c) cell.classList.add('selected');
    if(lastMove&&([lastMove.from,lastMove.to].some(p=>p[0]===r&&p[1]===c))) cell.classList.add('last');
    if(king&&king[0]===r&&king[1]===c) cell.classList.add('check');
    if(options.some(p=>p[0]===r&&p[1]===c)) cell.classList.add(board[r][c]?'capture':'possible');
    if(board[r][c]) {
      const piece=document.createElement('span');
      piece.className='piece '+(board[r][c][0]==='w'?'white':'black');
      piece.textContent=pieces[board[r][c]];cell.appendChild(piece);
    }
    cell.addEventListener('click',()=>clickCell(r,c));boardElement.appendChild(cell);
  }
  drawCoordinates();
}
function drawCoordinates() {
  const files=flipped?'h g f e d c b a':'a b c d e f g h';
  const ranks=flipped?'1 2 3 4 5 6 7 8':'8 7 6 5 4 3 2 1';
  document.getElementById('files-bottom').textContent=files;
  document.getElementById('ranks-left').textContent=ranks.replaceAll(' ','\n');
}
function clickCell(r,c) {
  if(finished) return;
  if(selected&&options.some(p=>p[0]===r&&p[1]===c)){playMove(selected[0],selected[1],r,c);return;}
  if(board[r][c]&&side(board[r][c])===turn){selected=[r,c];options=legalMoves(board,r,c,castle);}
  else{selected=null;options=[];}
  drawBoard();
}
function drawHistory() {
  const historyElement=document.getElementById('history');historyElement.innerHTML='';
  if(!moveList.length) historyElement.innerHTML='<p class="empty">Здесь появятся сделанные ходы.</p>';
  for(let i=0;i<moveList.length;i+=2) {
    const row=document.createElement('div');row.className='history-row';
    const number=document.createElement('span');number.textContent=(Math.floor(i/2)+1)+'.';
    const white=document.createElement('strong');white.textContent=moveList[i].text;
    const black=document.createElement('strong');black.textContent=moveList[i+1]?moveList[i+1].text:'';
    row.append(number,white,black);historyElement.appendChild(row);
  }
  const count=Math.ceil(moveList.length/2);
  document.getElementById('move-count').textContent=count+' '+(count===1?'ход':count>1&&count<5?'хода':'ходов');
}
function undoMove() {
  if(!history.length) return;
  const old=history.pop();board=copyBoard(old.board);turn=old.turn;castle=copyCastle(old.castle);
  lastMove=old.lastMove;moveList=old.moveList.slice();selected=null;options=[];
  updateStatus();drawBoard();drawHistory();
}
function flipBoard(){flipped=!flipped;drawBoard();}
document.getElementById('restart').addEventListener('click',startGame);
document.getElementById('undo').addEventListener('click',undoMove);
document.getElementById('flip-side').addEventListener('click',flipBoard);
startGame();
