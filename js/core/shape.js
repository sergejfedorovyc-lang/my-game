/* ============================================================
   Форма экрана: лёжа (16:9) или стоя. Считает js/core/boot.js до первой картинки,
   здесь — то же самое для модулей и перевод касаний, когда страница нарисована повёрнутой.
   ============================================================ */
export const shape=globalThis.window?.__shape||{turn:false,wide:false,W:360,H:640,mode:'wide',phone:()=>false,fit(){},set(){}};
/* место касания в координатах игры */
export const at=e=>shape.turn?{x:e.clientY,y:shape.H-e.clientX}:{x:e.clientX,y:e.clientY};
/* прямоугольник элемента в координатах игры */
export function rect(el){
 const r=el.getBoundingClientRect();
 return shape.turn?{left:r.top,top:shape.H-r.right,width:r.height,height:r.width}:{left:r.left,top:r.top,width:r.width,height:r.height};
}
