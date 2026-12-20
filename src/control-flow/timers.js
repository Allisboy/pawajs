import { getContexters, safeEval } from "../utils.js";

export const after=(el,attr,context,graph)=>{
    createTimedExecutable(el,attr,context,graph,false)
}
export const every=(el,attr,context,graph)=>{
    createTimedExecutable(el,attr,context,graph,true)
}
const createTimedExecutable = (el, attr,context,graph,useInterval) => {
    const match = attr.name.match(/^(?:after|every)-\[(\d+)\]$/);
    if (!match) return;

    const time = Number(match[1]);
    const { values } = getContexters(context);
    const func = safeEval(attr.value, context);
    if (typeof func !== "function") return;

    const execute = () => {
        try {
            func(...values);
        } catch (error) {
            console.error(error.message, error.stack, `at ${attr.name}`);
        }
    };

    const timer = useInterval ? setInterval(execute, time) : setTimeout(execute, time);
    const clear = useInterval ? clearInterval : clearTimeout;

    graph.unMount.push(() => clear(timer));
};
