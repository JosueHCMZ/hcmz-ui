/* Keyframes cc-* del muñeco (copia de components/claude/mascota.css del portal). Se inyectan desde el pedazo diferido:
   nada de esto entra al CSS inicial del módulo. */
export const CSS_MASCOTA = `.cc g,.cc rect{transform-box:fill-box}
@keyframes cc-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}
@keyframes cc-parpadeo{0%,86%,100%{transform:scaleY(1)}88%{transform:scaleY(.12)}90%{transform:scaleY(1)}93%{transform:scaleY(1)}95%{transform:scaleY(.12)}97%{transform:scaleY(1)}}
@keyframes cc-mirar{0%,20%{transform:translateX(0)}25%,45%{transform:translateX(-1px)}50%,70%{transform:translateX(0)}75%,95%{transform:translateX(1px)}}
@keyframes cc-pata{0%,49%{transform:translateY(0)}50%,100%{transform:translateY(-1px)}}
@keyframes cc-saludo{0%,100%{transform:translateY(0)}25%,75%{transform:translateY(-2px)}50%{transform:translateY(-1px)}}
@keyframes cc-brazo{0%,80%,100%{transform:translateY(0)}85%,95%{transform:translateY(-1px)}}
@keyframes cc-salto{0%,30%,100%{transform:translateY(0)}10%,20%{transform:translateY(-2px)}}
@keyframes cc-brinco{0%,100%{transform:translateY(0) scale(1,1)}15%{transform:translateY(0) scale(1.15,.8)}45%{transform:translateY(-4px) scale(.9,1.15)}75%{transform:translateY(0) scale(1.12,.85)}}
@keyframes cc-caminar{0%,100%{transform:translateX(-1px)}50%{transform:translateX(1px)}}
@keyframes cc-respirar{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.92)}}
@keyframes cc-ladeo{0%,100%{transform:rotate(0)}50%{transform:rotate(-4deg)}}
@keyframes cc-baile{0%,100%{transform:rotate(-7deg) translateX(-1px)}50%{transform:rotate(7deg) translateX(1px)}}
@keyframes cc-puntos{0%,32%{opacity:1}33%,100%{opacity:.15}}
@keyframes cc-z{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(2px,-4px);opacity:0}}
@keyframes cc-vapor{0%{transform:translate(0,0);opacity:0}20%{opacity:.9}100%{transform:translate(1px,-3px);opacity:0}}
@keyframes cc-malabar{0%{transform:translate(-6px,3px)}25%{transform:translate(-3px,-4px)}50%{transform:translate(3px,-5px)}75%{transform:translate(6px,2px)}100%{transform:translate(-6px,3px)}}
@keyframes cc-polvo{0%{transform:scale(1);opacity:.55}100%{transform:translateY(-6px) scale(2.4);opacity:0}}
@keyframes cc-chispa{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.4);opacity:0}}
@keyframes cc-helice{0%,49%{transform:scaleY(1)}50%,100%{transform:scaleY(.2)}}
@keyframes cc-remo{0%,100%{transform:rotate(0)}50%{transform:rotate(22deg)}}
@keyframes cc-ola{0%,100%{transform:translateX(0)}50%{transform:translateX(1.5px)}}
@keyframes cc-llama{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.55)}}
@keyframes cc-sirena{0%,49%{opacity:1}50%,100%{opacity:.15}}
@keyframes cc-haz{0%,100%{opacity:.35}50%{opacity:.6}}
@keyframes cc-vaiven{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@keyframes cc-brillo{0%,70%,100%{opacity:0}80%,90%{opacity:1}}
@keyframes cc-destello{0%,78%{transform:translateX(0);opacity:0}80%{opacity:.55}96%{opacity:.55}100%{transform:translateX(11px);opacity:0}}
.cc-lite *{animation-play-state:paused!important}.cc-lite:hover *{animation-play-state:running!important}
@keyframes cc-flota{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}
@keyframes cc-pop{0%{transform:scale(0);opacity:0}30%{transform:scale(1.25);opacity:1}45%,100%{transform:scale(1);opacity:1}}
@keyframes cc-estrella{0%,100%{transform:scale(.3);opacity:0}50%{transform:scale(1);opacity:1}}
@keyframes cc-levantar{0%,100%{transform:translateY(-1px)}50%{transform:translateY(-3px)}}
@keyframes cc-levitar{0%,100%{transform:translateY(-1px)}50%{transform:translateY(-2.5px)}}
@keyframes cc-girar{0%,100%{transform:scaleX(1)}25%,75%{transform:scaleX(.08)}50%{transform:scaleX(-1)}}
@keyframes cc-aplauso-i{0%,100%{transform:translate(0,0)}50%{transform:translate(2.2px,-1px)}}
@keyframes cc-aplauso-d{0%,100%{transform:translate(0,0)}50%{transform:translate(-2.2px,-1px)}}
@keyframes cc-lagrima{0%{transform:translateY(0);opacity:1}100%{transform:translateY(5px);opacity:0}}
@keyframes cc-laser{0%,100%{transform:translateY(0)}50%{transform:translateY(8px)}}
@keyframes cc-confeti{0%{transform:translateY(-3px) rotate(0);opacity:0}12%{opacity:1}100%{transform:translateY(13px) rotate(200deg);opacity:0}}
@keyframes cc-aura{0%,100%{opacity:.15}50%{opacity:.7}}
@keyframes cc-rotor{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.15)}}
@keyframes cc-vivo{0%,100%{transform:translateY(0) scale(1,1)}45%{transform:translateY(-.4px) scale(.985,1.035)}}
@keyframes cc-sombra{0%,100%{transform:scale(1);opacity:1}15%{transform:scale(1.12);opacity:1}45%{transform:scale(.62);opacity:.45}75%{transform:scale(1.08);opacity:1}}
@keyframes cc-chisporroteo{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.2;transform:scale(.4)}}
@keyframes cc-toc{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px) rotate(-.4deg)}75%{transform:translateX(2px) rotate(.4deg)}}
@media (prefers-reduced-motion:reduce){.cc *{animation:none!important}}
@keyframes cc-globo{0%{transform:translateY(3px) scale(.96);opacity:0}100%{transform:none;opacity:1}}
.cc-globo{animation:cc-globo .18s ease-out}
@media (prefers-reduced-motion:reduce){.cc-globo{animation:none}}
@keyframes cc-habla{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.35)}}`;
