import { Active } from "./src/builtIn/Active.js";
import { Transition } from "./src/builtIn/viewTransition.js";

/**
 * Development state and debug-tool factories.
 * @see setDev
 * @see getDev
 */
import { getDev, setDev } from "./src/dev/index.js";
import { Plugin } from "./src/dev/plugin.js";
import { PawaRender } from "./src/graph/index.js";

/**
 * Component hooks and template helpers.
 * @see useAsync
 * @see useContext
 * @see runEffect
 */
import {
   forwardProps,
  html,
  isHydrating,
  isServer,
  PawaCustomEvent,
  runEffect,
  setContext,
  useAsync,
  useContext,
  useInnerContext,
  useInsert,
  useRef,
  useValidateComponent,
} from "./src/hooks/index.js";
import { RegisterComponent, triggerLazyLoad } from "./src/hooks/registerComponent.js";
import { $state, isProxy, schedule, stateWatch, useStorage } from "./src/hooks/state.js";
import { components, hmrComponentsMap, lazyComponentElement, lazyComponents,snapshotInsert,sameInitial,addLazyComponentElement } from "./src/global.js";
import { getComponentGraph, setComponentGraph,createComponent,keepComponentGraph } from "./src/component/index.js";
import { queueEffect,trigger,TransMap,activeEffect,createEffect,deleteEffect,errorControl,listeners,runWithEffect,stopEffect,targetMap,track } from "./src/reactive.js";
import { propsValidator,sanitizeTemplate } from "./src/component/utils.js";
import { getContexters,processNode,safeEval,splitAndAdd } from "./src/utils.js";
import { initialize  as ifInitializer} from "./src/control-flow/if.js";
import { initializer as forInitializer } from "./src/control-flow/for.js";
import { initializer as keyInitializer } from "./src/control-flow/key.js";
import { setChained } from "./src/control-flow/utils.js";
import { Graph } from "./src/graph/graph.js";
import { ElementProperty } from "./src/pawaElement.js";
import { getServerInstance, setServer } from "./src/server/index.js";
import { primaryAttribute } from "./src/store.js";
let RootGraph

/**
 * Starts a Pawajs application in a DOM container.
 * @param {HTMLElement} el Root application container.
 * @param {Record<string, any>} [context={}] Initial render context.
 * @returns {void}
 */
export const pawaStartApp = (el, context = {}) => {
  const { render, renderGraph:rootGraph } = PawaRender(null, context);
  RootGraph=rootGraph
  render(el);
};

/**
 * Enables or disables Pawajs developer tooling.
 * @param {boolean} [enabled=true] Whether development mode is enabled.
 * @returns {PawaDev} The active Pawa development-tool instance.
 */
export const pawaDebug = (enabled = true) => {
  return setDevelopment(enabled)
}
/**
 * Sets the development-mode flag and initializes the Pawa debug instance.
 * @param {boolean} [enabled=true] Whether development mode is enabled.
 * @returns {PawaDev} The active Pawa development-tool instance.
 */
export const setDevelopment = (enabled = true) => {
  const shouldEnable = Boolean(enabled)
  
  if (typeof globalThis !== 'undefined') {
    globalThis.__PAWA_DEBUG__ = shouldEnable
  } 
  if (typeof window !== 'undefined') {
    window.__PAWA_DEBUG__ = shouldEnable
  }

  return setDev(shouldEnable)
}
/**
 * Returns whether Pawajs development mode is currently enabled.
 * @returns {boolean}
 */
export const getDevelopment = () => getDev()
/**
 * Public Pawajs runtime exports.
 *
 * Includes component registration, reactive state, hooks, render graphs,
 * control flow initializers, development helpers, server utilities, and DOM helpers.
 */
export {
  useAsync,
  PawaCustomEvent,
  isServer,
  isHydrating,
  primaryAttribute,
  getServerInstance,
  setServer,
  ElementProperty,
  Graph,
  ifInitializer,
  keyInitializer,
  setChained,
  forInitializer,
  stateWatch,
  getContexters,
  processNode,
  safeEval,
  trigger,
  activeEffect,
  createEffect,
  errorControl,
  listeners,
  runWithEffect,
  stopEffect,
  propsValidator,
  sanitizeTemplate,
  targetMap,
  track,
  splitAndAdd,
  queueEffect,
  createComponent,
  keepComponentGraph,
  snapshotInsert,
  sameInitial,
  addLazyComponentElement,
  setComponentGraph,
  getComponentGraph,
  triggerLazyLoad,
  Plugin,
   $state,
  isProxy,
   Active,
  Transition,
  useInsert,
  useRef,
  html,
  setContext,
  useContext,
  RegisterComponent,
  useValidateComponent,
  runEffect,
  useInnerContext,
  forwardProps,
  components,
  hmrComponentsMap,
  lazyComponents,
  lazyComponentElement,
  PawaRender,
  getDev,
  setDev,
  schedule,
  useStorage
};
export { RootGraph };
