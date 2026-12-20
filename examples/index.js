import { pawaStartApp,$state, RegisterComponent, useValidateComponent, runEffect, useInnerContext, useInsert, forwardProps, Transition, Active } from "../index.js";
import { schedule, useStorage } from "../src/hooks/state.js";
const user=useStorage(()=>$state(false),'user')
const set=()=>{
    schedule(()=>user.value=!user.value)
}
const CustomTextArea=({...props})=>{
    forwardProps(props)
    return `<textarea -- ></textarea>`
}
const div=document.createElement('div')
div.innerHTML='<textarea></textarea>'
console.log(div.firstElementChild.tagName);

const AsyncCompo=async()=>{
    await Promise.resolve(true)
    return `
    <div>
        <h1>This is an Async component</h1>
    </div>
    `
}
const items=$state([
    {name:'james',id:938449},{name:'joy',id:736497},{name:'josh',id:997287}
])
const remove=(key)=>{
    items.value=items.value.filter(n => n.id !== key)
}
const Counter=({...props})=>{
    
    useInsert({data:'users'})
    return  `
     <slot></slot>`
}
const userName=$state('Allwell')
const attributeTestMuted=$state(false)
const attributeTestMutedResult=$state('click “Read audio.muted”')
const attributeTestSrcdoc=$state('<h3>Initial iframe document</h3>')
const toggleAttributeTestMuted=()=>{
    attributeTestMuted.value=!attributeTestMuted.value
}
const checkAttributeTestMuted=()=>{
    attributeTestMutedResult.value=String(document.getElementById('attribute-test-audio').muted)
}
const updateAttributeTestSrcdoc=()=>{
    attributeTestSrcdoc.value=`<h3>Updated iframe document at ${new Date().toLocaleTimeString()}</h3>`
}
const promise=()=>new Promise((r)=>{
    setTimeout(() => {
        r({
            user:'Allwell',
            age:24
        })
    }, 6000);
})
RegisterComponent(Counter,Transition,Active,AsyncCompo,CustomTextArea)
RegisterComponent.lazy('Text',()=>import('./Text.js'))
pawaStartApp(document.getElementById('app'),{user,set,items,remove,promise,userName,attributeTestMuted,attributeTestMutedResult,attributeTestSrcdoc,toggleAttributeTestMuted,checkAttributeTestMuted,updateAttributeTestSrcdoc})

