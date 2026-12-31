'use strict'
const crypto=require('node:crypto')
const password=process.env.GAME_PASSWORD
if(!password)throw new Error('Add GAME_PASSWORD to the service environment before starting.')
const token=crypto.randomBytes(32).toString('hex')
function authorized(req){
 return (req.headers.cookie||'').split(';').some(c=>c.trim()==='ashfall='+token)
}
function originOK(req){
 const host=req.headers.host
 return host&&req.headers.origin==='https://'+host
}
function gate(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 if(req.url==='/health'){res.writeHead(200);res.end('ok');return false}
 if(req.method==='POST'&&req.url==='/login'){
  if(!originOK(req)){res.writeHead(403).end();return false}
  let body=''
  req.on('data',chunk=>{if(body.length<4096)body+=chunk})
  req.on('end',()=>{
   const valid=body.length<=4096&&new URLSearchParams(body).get('password')===password
   if(valid)res.setHeader('Set-Cookie','ashfall='+token+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800')
   res.writeHead(303,{Location:valid?'/':'/?retry'}).end()
  })
  return false
 }
 if(req.method!=='GET'){res.writeHead(405).end();return false}
 if(authorized(req)&&req.url!=='/?retry')return true
 if(req.url!=='/'&&req.url!=='/?retry'){res.writeHead(403).end();return false}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
 res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ashfall | Squad access</title>
 <style>body{display:grid;place-items:center;margin:0;min-height:100vh;background:radial-gradient(ellipse at top,#233744,#080e15 75%);color:#fff2ce;font:bold 14px monospace}form{width:min(350px,85vw);border-top:3px solid #ffa043;padding-top:26px}h1{font:italic 950 60px Arial;letter-spacing:-5px;margin:6px 0 24px}small{letter-spacing:3px;color:#ffae57}input,button{font:inherit;box-sizing:border-box;display:block;width:100%;margin:10px 0 16px;padding:15px;border:1px solid #566573;color:white;background:#101924}button{cursor:pointer;background:#ffa043;color:#0d1721;border:none}</style>
 <form method="post" action="/login"><small>OUTPOST 09 / PRIVATE SQUAD</small><h1>ASHFALL</h1>
 <label>Squad password<input type="password" name="password" autocomplete="current-password" autofocus required></label>
 ${req.url==='/?retry'?'Incorrect password. Try again.':''}<button>ENTER SAFE HOUSE →</button></form>`)
 return false
}
module.exports={gate,authorized,originOK}
