import { getComponentGraph, keepComponentGraph } from "../component/index.js";
import { PawaRender } from "../graph/index.js";
import { createEffect } from "../reactive.js";
import { getContexters, safeEval } from "../utils.js";
export const Awaits=(el, attr, context,  graph)=>{
    const comment = document.createComment("Await");
    const {render,renderGraph}=PawaRender(graph,context)
    renderGraph.nodeType='await'
    renderGraph.control = comment;
    const componentGraph=getComponentGraph()
    const {values}=getContexters(context)
    const cache=safeEval(attr.value,context)
    const awaits=el.cloneNode(true)
    let whileAwait=null
    let awaitError=null
    let generation=0
    while (el.nextElementSibling?.hasAttribute('as-fallback') || el.nextElementSibling?.hasAttribute('as-catch')) {
        if (el.nextElementSibling.hasAttribute('as-fallback')) {
            whileAwait=el.nextElementSibling.cloneNode(true)
            el.nextElementSibling.remove()
        }else {
            awaitError=el.nextElementSibling.cloneNode(true)
            el.nextElementSibling.remove()
            awaitError.removeAttribute('catch')
        }
    }
    el.replaceWith(comment)
    const clearElement=async()=>{
        renderGraph.killDown()
        await renderGraph.remove()
    }
    const showFallback=()=>{
        if (!whileAwait || !comment.parentElement) return
        const fallback=whileAwait.cloneNode(true)
        fallback.removeAttribute('as-fallback')
        comment.parentElement.insertBefore(fallback, comment)
        render(fallback)
    }
    const apply=(newElement,type,res)=>{
        if (!comment.parentElement) return
        comment.parentElement.insertBefore(newElement, comment)
        const as=newElement.getAttribute('as') ?? type
        newElement.removeAttribute('as')
        const item={
            ...context,
            [as]:res
        }
        const {render:rend,renderGraph:carrier}=PawaRender(renderGraph,item)
        carrier.nodeType='resolved'
        rend(newElement)
    }
    const evaluate=()=>{
        const currentGeneration=++generation
        let promise
        try {
            promise=typeof cache === 'function' ?cache(...values)() :cache
        } catch (error) {
            console.error('[Await Error]',error,'the await expression must be a function that returns a promise or a promise itself');
            throw {
                msg:error.message,
                ref:el,
                effect:'Awaiting',
                exp:attr.value
            }
        }

        clearElement().then(()=>{
            if (currentGeneration !== generation || !comment.parentElement) return
            showFallback()
            Promise.resolve(promise).then(async res=>{
                if (currentGeneration !== generation || !comment.parentElement) return
                await clearElement()
                if (currentGeneration !== generation || !comment.parentElement) return
                keepComponentGraph(componentGraph)
                const resolved=awaits.cloneNode(true)
                resolved.removeAttribute('await')
                apply(resolved,'res',res)
            }).catch(async err=>{
                if (currentGeneration !== generation || !comment.parentElement) return
                await clearElement()
                if (currentGeneration !== generation || !comment.parentElement) return
                awaitError?.removeAttribute?.('as-catch')
                clearElement()
                keepComponentGraph(componentGraph)
                if (awaitError) {
                    apply(awaitError.cloneNode(true),'error',err)
                }
                console.log(err)
            })
        })
    }
        evaluate()
   
}