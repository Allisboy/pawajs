import { createEffect } from "../reactive.js"

export const pluginMap=new Map()
/**
 * * Used with '@pluginName' to register a plugin that can be used in the PawaJS framework. The plugin should return a function that will be called with the element, attribute, graph, and context as arguments. The returned function can be used to perform any necessary operations on the element or its attributes.
 * eg it can be used to create a custom directive that can be used in the PawaJS framework.
 * if it has Uppercase in the name use plugin-name
 * @param {string} name
 * @param {(el:HTMLElement,attr:{value:string,name:string},graph:{},context={})=>Function | undefined} callback
 */
export const Plugin=(name,callback)=>{
    if (pluginMap.has(name)) {
        
    }
    pluginMap.set(name, callback)
}

export const initializePlugin=(name,el,graph,attr,context)=>{
    if (pluginMap.has(name)) {
        const plugin=pluginMap.get(name)
        const evaluate=plugin(el,attr,graph,context)
        if (typeof evaluate === 'function') {
            createEffect(()=>evaluate(),graph)
        }
    }
}