export const splitAndAdd = (str) => str.split("-").join("").toUpperCase();
export const getContexters = (contexts = {}) => {
  const keys = Object.keys(contexts);
  const resolvePath = (path, obj) => {
    return path.split(".").reduce((acc, key) => acc?.[key], obj);
  };
  const values = keys.map((key) => resolvePath(key, contexts));
  return { keys, values };
};
const expressionCache = new Map();
export const safeEval = (expression, context, resolve = false) => {
  try {
    const { keys, values } = getContexters(context);

    const cacheKey = expression + "|||" + keys.join(",");

    let func = expressionCache.get(cacheKey);
    if (!func) {
      func = new Function(
        ...keys,
        `
      const require=null
      return ${expression}
      `,
      );
      
    }
      expressionCache.set(cacheKey, func);
    
    if (resolve) {
      return func(...values);
    } else {
      return func;
    }
  } catch (error) {
    console.log(error);
  }
};

export const replaceExpressions = (value, replace) => {
  const text = String(value ?? "");
  let result = "";
  let cursor = 0;

  while (true) {
    const start = text.indexOf("@{", cursor);
    if (start === -1) {
      return result + text.slice(cursor);
    }

    let index = start + 2;
    let depth = 1;
    let quote = null;
    let escaped = false;
    let lineComment = false;
    let blockComment = false;

    while (index < text.length && depth > 0) {
      const char = text[index];
      const next = text[index + 1];

      if (lineComment) {
        if (char === "\n" || char === "\r") lineComment = false;
      } else if (blockComment) {
        if (char === "*" && next === "/") {
          blockComment = false;
          index++;
        }
      } else if (quote) {
        if (escaped) {
          escaped = false;
        } else if (char === "\\") {
          escaped = true;
        } else if (char === quote) {
          quote = null;
        }
      } else if (char === "'" || char === '"' || char === "`") {
        quote = char;
      } else if (char === "/" && next === "/") {
        lineComment = true;
        index++;
      } else if (char === "/" && next === "*") {
        blockComment = true;
        index++;
      } else if (char === "{") {
        depth++;
      } else if (char === "}") {
        depth--;
      }

      index++;
    }

    if (depth !== 0) {
      return result + text.slice(cursor);
    }

    result += text.slice(cursor, start);
    result += replace(text.slice(start + 2, index - 1));
    cursor = index;
  }
};

export const processNode = (node, itemContext) => {
  if (typeof itemContext === "number") {
    return;
  }

  if (node.attributes) {
    Array.from(node.attributes).forEach((attr) => {
      if (attr.name !== "for-key") return;
      const newValue = attr.value.replace(/{{(.+?)}}/g, (match, exp) => {
        // The pawaEl is the element holding the for-each directive.
        const result = safeEval(exp, itemContext, true);
        return result ?? match;
      });
      attr.value = newValue;
    });
  }
};
