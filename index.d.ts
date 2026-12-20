/**
 * Runtime graph instance used by the render pipeline.
 * Owns lifecycle, effects, and DOM refs for a component or control-flow region.
 * Not a virtual DOM node — structural ownership only.
 */
export interface PawaGraph {
  /** DOM node, comment anchor, or nested graph root this instance controls. */
  ref: any;

  /** Semantic kind of this node (e.g. component, condition, for-each, template). */
  nodeType: 'component' | 'condition' | 'for-each' | 'template' | (string & {});

  /** Whether this region is tied to async work (e.g. await). */
  async: boolean;

  /** Resolved or reactive props for a component instance. */
  props: Record<string, any>;

  /** Child component instances or slot-related nodes. */
  componentChildren: any[];

  /** Values inserted into template scope at setup (useInsert / initial bindings). */
  initialInsert: Record<string, any>;

  /** Stable identity for list/key regions. */
  key: string;

  /** Current branch or control-flow cursor (e.g. active condition id). */
  current: string;

  /** High-level graph category (e.g. pawa-dom). */
  type: string;

  /** Attributes/props not mapped into the main props object. */
  restProps: Record<string, any>;

  /** Parent graph, or null at the root. */
  parent: PawaGraph | null;

  /** Child ownership graphs (nested components and control flow). */
  children: PawaGraph[];

  /** Control-flow anchor (often a comment) or related control metadata. */
  control: Record<string, any>;

  /** True until the first successful mount/continue pass completes. */
  firstTime: boolean;

  /** Whether enter transitions/hooks should run on the next paint. */
  entrance: boolean;

  /** Mount callbacks scheduled after the instance is attached. */
  mount: Function[];

  /** Enter transition/lifecycle hooks (e.g. Transition onEnter). */
  onEnter: Function[];

  /** Cross-boundary bag (e.g. values carried across component graphs). */
  transport: Record<string, any>;

  /** Previous graph or boundary context when replacing an instance. */
  former: any;

  /** Exit transition/lifecycle hooks; may be async. */
  onExit: Function[];

  /** Cleanup callbacks run on teardown (subscriptions, timers, etc.). */
  unMount: Function[];

  /** Effect disposer functions registered under this graph. */
  effect: Function[];

  /** Server/client prop-recall handlers when props change after continue. */
  reProps: any[];

  /** Template/evaluation context for this instance. */
  context: Record<string, any>;

  /** Debug or component display name. */
  name: string;

  /** Effects that do not write (read-only tracking helpers). */
  readOnlyEffect: any[];

  /** List/array-driven effects (e.g. for-each drivers). */
  arrayEffect: any[];

  /** Callbacks run before mount. */
  beforeMount: Function[];

  /** When true, teardown should dispose this node and descendants. */
  kill: boolean;

  /** Inactive (paused) effect or child bookkeeping for Active-style regions. */
  unActive: any[];

  /** Whether this region is active and should apply updates. */
  active: boolean;

  /** Whether this graph is rendering on the server. */
  inServer: boolean;

  /** Whether this graph is hydrating existing server markup. */
  hydrating: boolean;

  /** Index among parent.children. */
  index: number;

  /** Inserts a node after this graph's rendered output. */
  insertAfter: (node: Node) => void;

  /** Finds the next rendered element after this graph. */
  findNextEl: (graph?: PawaGraph) => HTMLElement | Comment | null;

  /** Runs all registered effect disposers. */
  terminate: () => void;

  /**
   * Moves this node's DOM (and nested structure) relative to a comment anchor.
   * Used for list reorder and branch placement.
   */
  move: (comment?: any) => void;

  /**
   * Resolves the underlying DOM element(s) from ref chains.
   * @param all When true, collect multiple roots (e.g. template graphs).
   * @param and Reserved/extension flag for multi-root resolution.
   */
  getElement: (all?: boolean, and?: boolean) => any;

  /** Removes this node from parent.children. */
  fromParent: () => void;

  /** Marks this node and all descendants with kill for teardown. */
  killDown: () => void;

  /** Refreshes ref after DOM swap or continue adopt. */
  updateRef: () => void;

  /**
   * Tears down lifecycle, effects, and DOM for this subtree.
   * @param node When true, prefer node-level removal semantics.
   */
  remove: (node?: boolean) => Promise<any>;

  /**
   * Renders or continues into an element.
   * @param refresh When false, bind the host only (continue / no deep child walk).
   */
  render?: (el: HTMLElement, refresh?: boolean) => void;

  /** Replaces the evaluation context used by nested render. */
  setContext?: (contexts: Record<string, any>) => void;

  /** Extension bag for SSR flags, plugins, and internal metadata. */
  [key: string]: any;
}

/**
 * Runtime dev metadata produced by the Pawa debugging tools.
 * Tracks errors, effect/render counts, and coarse performance samples.
 */
export interface PawaDev {
  /** Whether the debug tool layer is active. */
  tool: boolean;

  /** Collected runtime errors and warnings. */
  errors: any[];

  /** Number of effects registered or run while debugging. */
  totalEffect: number;

  /** Number of render passes observed. */
  renderCount: number;

  /** Timing samples for renders, effects, and components. */
  performance: {
    /** Render durations (ms samples). */
    renderTime: number[];
    /** Effect durations (ms samples). */
    effectTime: number[];
    /** Component setup durations (ms samples). */
    componentTime: number[];
    /** Session or batch start timestamp. */
    start: number;
    /** Session or batch end timestamp. */
    end: number;
  };

  /** Live component set or aggregated component count. */
  components: Set<any> | number;

  /** Subscribers notified on debug events. */
  listeners: Set<Function>;

  /**
   * Subscribes to debug bus events.
   * @returns Unsubscribe function.
   */
  subscribe(cb: (event: { type: string; data: any }) => void): () => void;

  /** Emits a debug event to all subscribers. */
  emit(type: string, data: any): void;

  /**
   * Records a structured error or warning for the dev overlay and logs.
   */
  setError(options?: {
    el?: HTMLElement | PawaElement;
    msg?: string;
    directives?: string;
    stack?: string;
    template?: string;
    warn?: boolean;
    effect?: any;
    ref?: any;
    exp?: string;
  }): any;

  /** Clears the collected error list. */
  clearErrors(): void;

  /** Returns a serializable snapshot of debug counters and errors. */
  getSnapshot(): {
    renderCount: number;
    totalEffect: number;
    performance: any;
    errors: any[];
    componentCount: number;
    [key: string]: any;
  };

  /** Logs a render timing sample. */
  logRender(c: any, t: any): void;

  /** Logs an effect timing sample. */
  logEffect(e: any, t: any): void;

  /** Logs a component setup timing sample. */
  logComponent(n: any, t: any): void;
}

/**
 * HTMLElement augmented with Pawa runtime fields after render/continue.
 */
export interface PawaElement extends HTMLElement {
  /** Active template/evaluation context for this element. */
  context: object;

  /** Owning structure graph for this host, when bound. */
  graph: PawaGraph;

  /**
   * Runs a keyframe-style animation helper when provided by the runtime.
   * @param frames Class or style frame list.
   */
  animation: (frames: string[]) => Promise<void>;

  /** Runtime-added fields (bindings, markers, etc.). */
  [key: string]: any;
}
/**
 * Context handle used by the component context API.
 */
export interface ContextHandle<T = any> {
  id: string;
  setValue: (val?: T) => void;
}

/**
 * Input accepted by the state factory.
 */
export type StateInput<T> = T | (() => T) | (() => Promise<T>);

/**
 * Reactive state container.
 */
export interface State<T> {
  value: T;
  readonly id: string;
  async?: boolean;
  failed?: boolean;
  retry?: () => void;
}

/**
 * The reactive evaluator returned by a plugin registration callback.
 */
export type PluginEvaluator = () => void | (() => void);

/**
 * Callback used to initialize a custom `@attribute` plugin.
 */
export interface PluginCallback {
  (
    el: HTMLElement | PawaElement,
    attr: { name: string; value: string },
    graph?: PawaGraph,
    context?: Record<string, any>,
  ): void | PluginEvaluator;
}

/**
 * Constructor accepted by a component prop contract.
 * Array unions allow a prop to accept more than one runtime type.
 */
export type PropType =
  | StringConstructor
  | NumberConstructor
  | BooleanConstructor
  | ArrayConstructor
  | ObjectConstructor
  | FunctionConstructor;

/**
 * Validation and fallback rules for one component prop.
 * @template T Expected runtime value type.
 */
export interface ComponentPropDefinition<T = any> {
  /** Runtime constructor used to validate the prop. */
  type?: PropType | readonly PropType[];
  /** Value used when the prop is omitted and strict validation is disabled. */
  default?: T;
  /** Custom validation error message. */
  err?: string;
  /** When true, an omitted prop throws a validation error. */
  strict?: boolean;
}

/**
 * Component prop contract keyed by prop name.
 */
export type ComponentPropContract<
  TProps extends Record<string, any> = Record<string, any>
> = {
  [K in keyof TProps]?: ComponentPropDefinition<TProps[K]>;
};

/**
 * Pawajs getter-prop type for component props.
 *
 * Component props are exposed as getter functions at runtime:
 * `props.count()` instead of `props.count`.
 *
 * @template TProps Plain prop values declared by the component.
 */
export type PawaProps<TProps extends Record<string, any>> = {
  [K in keyof TProps]: () => TProps[K];
};

/**
 * A single Pawajs getter-prop function.
 * @template T Plain value returned by the getter.
 */
export type PawaGetterProp<T = any> = () => T;

/**
 * Component function shape shared by Pawajs runtime components.
 * @template TProps Component props accepted by the function.
 */
export interface PawaComponent<
  TProps extends Record<string, any> = Record<string, any>
> {
  (props: PawaProps<TProps>): string | void | null | Promise<string | void | null>;
  validateProps?: ComponentPropContract<TProps>;
  client?: boolean;
  [key: string]: any;
}



/**
 * Starts the Pawa application and mounts the root graph into the given element.
 * @param el The root application container.
 * @param context Optional render context.
 */
export const pawaStartApp: (el: HTMLElement, context?: Record<string, any>) => void;

/**
 * Enables or disables the developer tooling.
 * @param enabled Toggle the runtime debugger.
 */
export const pawaDebug: (enabled?: boolean) => PawaDev;

/**
 * Sets the development mode flag and creates the debug instance.
 * @param enabled Whether debug mode should be active.
 */
export const setDevelopment: (enabled?: boolean) => PawaDev;

/**
 * Returns the active development flag.
 */
export const getDevelopment: () => boolean;

/** Returns whether Pawa development mode is enabled. */
export const getDev: () => boolean;

/** Evaluates an expression using the supplied Pawajs context. */
export const safeEval: (expression: string, context?: Record<string, any>, resolve?: boolean) => any;

/** Registered component constructors, keyed by their normalized names. */
export const components: Map<string, Function>;

/** Components currently associated with hot reload updates. */
export const hmrComponentsMap: Map<string, any[]>;

/** Registered lazy component loaders. */
export const lazyComponents: Map<string, any>;

/** DOM elements waiting for their lazy component to load. */
export const lazyComponentElement: Map<string, any[]>;

/**
 * Enables or disables the Pawa debug runtime.
 * @param enabled Debug flag.
 */
export const setDev: (enabled?: boolean) => PawaDev;

/**
 * Registers a custom `@attribute` plugin.
 * @param name Normalized plugin name; `@focus-when` maps to `focusWhen`.
 * @param callback Plugin initializer, optionally returning a reactive evaluator.
 */
export const Plugin: (name: string, callback: PluginCallback) => void;

/**
 * Creates a reactive state container.
 * @param initialValue Initial state value or a factory function.
 * @param section Optional storage key or dependency list.
 */
export const $state: <T>(initialValue: StateInput<T>, section?: string | null | Function[] | Object[] | string[]) => State<T>;

/**
 * Detects whether a value is a Pawa proxy.
 * @param value Value to inspect.
 */
export const isProxy: (value: any) => boolean;

/**
 * Conditional visibility helper component.
 */
export const Active: (props: { show: () => boolean; [key: string]: any }) => string;

/**
 * Transition helper for enter/exit animation hooks.
 */
export const Transition: (props: {
  name?: () => string;
  duration?: () => number;
  enter?: () => any;
  exit?: () => any;
  [key: string]: any;
}) => string;

/**
 * Exposes variables into the current component template scope.
 * @param obj Variables to expose.
 */
export const useInsert: (obj?: Record<string, any>) => void;

/**
 * Creates a ref object.
 */
export const useRef: <T = any>(value: T | null) => { value: T | null };

/**
 * Tagged template helper for HTML strings.
 */
export const html: {
  (strings: TemplateStringsArray, ...values: any[]): string;
  (template: string): string;
};

/**
 * Creates a context provider handle.
 */
export const setContext: <T = any>() => ContextHandle<T>;

/**
 * Reads a context value from the currently active component graph.
 * @param context Context handle returned by setContext().
 */
export const useContext: <T = any>(context: ContextHandle<T>) => T | undefined;

/**
 * Validates a component's prop contract.
 * @param component Component constructor.
 * @param object Prop validation map.
 *
 * Component props are declared as plain values in the prop contract, but
 * they are exposed to the component as getter functions. For example:
 * `PawaProps<{ count: number }>` becomes `{ count: () => number }`.
 */
export const useValidateComponent: {
  <TProps extends Record<string, any>>(
    component: PawaComponent<TProps>,
    object: ComponentPropContract<TProps>
  ): void;
  (component: Function, object: ComponentPropContract): void;
};

/**
 * Registers one or more component constructors into the global registry.
 */
export const RegisterComponent: {
  (...args: Array<string | Function>): void;
  /**
   * Registers lazy components keyed by name.
   */
  lazy: (...args: Array<string | string[] | Function>) => Promise<void>;
};

/**
 * Runs a lifecycle or reactive side effect.
 * @param callback Effect callback.
 * @param deps Dependency set or lifecycle mode.
 */
export const runEffect: (callback: (comment?: any) => void | (() => void), deps?: any[] | object | number | null) => void;

/**
 * Reads the parent component context.
 */
export const useInnerContext: <T = any>() => T | undefined;

/**
 * Forwards props into the current component scope.
 * @param props Props object to forward.
 */
export const forwardProps: (props?: Record<string, any>) => void;

/**
 * Exposes the current root graph instance.
 */
export const RootGraph: any;

/**
 * Updates the current component graph.
 */
export const setComponentGraph: (graph: PawaGraph) => void;

/**
 * Reads the current component graph.
 */
export const getComponentGraph: () => PawaGraph;

/**
 * Creates a persistent store that mirrors a state value in localStorage.
 * @param createCall Factory that returns the initial state value.
 * @param name Storage key.
 */
export const useStorage:<T>(createCall :() => State<T>, name: string) =>State<T>;

/**
 * Runs a callback with the component context captured by this hook.
 * The callback's return type is preserved, including when it returns a Promise.
 */
export interface AsyncContext {
  $async<T>(caller: () => T): T;
}

export const useAsync: () => AsyncContext;


/** Registers a custom event handler for Pawa elements. */
export const PawaCustomEvent: (
eventName: string,
handler: (
  el: HTMLElement | PawaElement,
  modifiers: Set<string>,
  options: { capture: boolean; once: boolean; passive: boolean },
  runHandler: (event: Event) => void,
) => void | (() => void),
) => void;

/** Returns whether the current component graph is rendering on the server. */
export const isServer: () => boolean;

/** Returns whether the current component graph is hydrating existing markup. */
export const isHydrating: () => boolean;

/** Attributes treated as primary Pawa directives. */
export const primaryAttribute: Set<string>;

/** Reads the currently configured server-side Pawa instance. */
export const getServerInstance: () => any;

/** Adds values to the configured server-side Pawa instance. */
export const setServer: (values?: Record<string, any>) => void;

/** Sets a DOM element property or initializes a matching property plugin. */
export const ElementProperty: (
  element: HTMLElement,
  name: string,
  value: any,
  graph?: PawaGraph,
  context?: Record<string, any>
) => boolean;

/** Initializes conditional rendering for an element. */
export const ifInitializer: (...args: any[]) => void;

/** Initializes keyed rendering for an element. */
export const keyInitializer: (...args: any[]) => void;

/** Initializes list rendering for an element. */
export const forInitializer: (...args: any[]) => void;

/** Links an if/else-if/else chain of elements. */
export const setChained: (element: HTMLElement, chained: any[], condition?: string) => Map<any, any>;

/** Watches reactive dependencies and returns a cleanup function. */
export const stateWatch: (
  callback: (...args: any[]) => any,
  dependencies: any[]
) => (() => void) | undefined;

/** Splits a template context into variable names and their values. */
export const getContexters: (contexts?: Record<string, any>) => {
  keys: string[];
  values: any[];
};

/** Processes directive attributes on a node using a template context. */
export const processNode: (node: HTMLElement, itemContext: Record<string, any> | number) => void;

/** Normalizes a component or tag name to its registry key. */
export const splitAndAdd: (name: string) => string;

/** Tracks a reactive property access. */
export const track: (target: object, key: PropertyKey) => void;

/** Triggers effects subscribed to a reactive property. */
export const trigger: (
  target: object,
  key: PropertyKey,
  transition?: { type?: string; [key: string]: any }
) => void;

/** Schedules a reactive effect. */
export const queueEffect: (effect: Function, dependencies: Map<any, any>, schedule?: boolean) => void;

/** Creates an effect and returns its disposer. */
export const createEffect: (
  callback: (id?: any) => any,
  graph: any,
  update?: (() => any) | null
) => () => void;

/** Runs a function while the supplied reactive effect is active. */
export const runWithEffect: (effect: Function, callback: () => any) => any;

/** Stops and cleans up a reactive effect. */
export const stopEffect: (effect: Function) => void;

/** Reports an error to the runtime's development tooling when available. */
export const errorControl: (error: any, details?: Record<string, any>) => any;

/** The currently active reactive effect. */
export let activeEffect: Function | null;

/** Reactive dependency map keyed by target objects. */
export const targetMap: WeakMap<object, Map<any, Set<Function>>>;

/** Reactive listeners keyed by target objects. */
export const listeners: WeakMap<object, any>;

/** Validates component props against a validation contract. */
export const propsValidator: (...args: any[]) => any;

/** Removes script tags from a template string. */
export const sanitizeTemplate: (template: string) => string;

/** Creates a component instance from an element and its render context. */
export const createComponent: (...args: any[]) => any;

/** Sets the currently active component graph. */
export const keepComponentGraph: (graph: any) => void;

/** Creates a snapshot of values inserted into a component context. */
export const snapshotInsert: (context: Record<string, any>) => Record<string, any>;

/** Checks whether two initial values are identical. */
export const sameInitial: (first: any, second: any) => boolean;

/** Adds an element or component loader to the lazy-load queue. */
export const addLazyComponentElement: (element: HTMLElement | string, callback: Function) => void;

/** Loads a registered lazy component by its tag name. */
export const triggerLazyLoad: (tagName: string) => void;

/**
 * Schedules a reactive update batch.
 * @param callback Callback to run through the scheduler.
 */
export const schedule: (callback: () => void) => void;

/**
 * Creates a render graph node.
 * @param graph Optional parent graph.
 */
export const Graph: (graph?: PawaGraph | any) => PawaGraph;

/**
 * Creates or reuses the render graph used by the runtime.
 */
export const PawaRender: (graph: any, contexts?: Record<string, any>) => {
  render: (el: HTMLElement, refresh?: boolean) => void;
  renderGraph: PawaGraph;
  setContext: (contexts: Record<string, any>) => void;
};

declare global {
  var __pawaDev: PawaDev;
  var __PAWA_DEBUG__: boolean;
}
