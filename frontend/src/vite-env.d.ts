/// <reference types="vite/client" />

declare module 'react' {
  export function useState<S>(initialState: S | (() => S)): [S, React.Dispatch<React.SetStateAction<S>>];
  export function useEffect(effect: React.EffectCallback, deps?: React.DependencyList): void;
  export function useRef<T>(initialValue: T): React.MutableRefObject<T>;
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: React.DependencyList): T;
  export function useMemo<T>(factory: () => T, deps: React.DependencyList): T;
  export function useContext<T>(context: React.Context<T>): T;
  export function useReducer<S, A>(reducer: React.Reducer<S, A>, initialState: S, init?: (s: S) => S): [S, React.Dispatch<A>];
  
  export interface FunctionComponent<P = {}> {
    (props: P, context?: any): React.ReactElement<any, any> | null;
    propTypes?: React.WeakValidationMap<P> | undefined;
    contextTypes?: React.ValidationMap<any> | undefined;
    defaultProps?: Partial<P> | undefined;
    displayName?: string | undefined;
  }

  export interface ClassComponent<P = {}, S = any> {
    readonly props: Readonly<P>;
    state: Readonly<S>;
    context: any;
    refs: {
      [key: string]: React.ReactInstance;
    };
    propTypes?: React.WeakValidationMap<P> | undefined;
    contextTypes?: React.ValidationMap<any> | undefined;
    childContextTypes?: React.ValidationMap<any> | undefined;
    defaultProps?: Partial<P> | undefined;
    render?: () => React.ReactNode;
    isReactComponent?: {};
    setState<K extends keyof S>(partial: ((prevState: Readonly<S>, props: Readonly<P>) => Partial<S> & Pick<S, K>) | Partial<S> & Pick<S, K>): void);
    setState<K extends keyof S>(partial: Partial<S> & Pick<S, K>): void;
    forceUpdate(callBack?: () => void): void;
    readonly context: any;
  }

  export interface ComponentClass<P = {}, S = any> extends React.Component<P, S> {}
  export interface StatelessComponent<P = {}> extends React.FunctionComponent<P> {}

  namespace JSX {
    export interface IntrinsicElements {
      div: React.DetailedHTMLProps<HTMLDivElement, HTMLElement>;
      span: React.DetailedHTMLProps<HTMLSpanElement, HTMLElement>;
      button: React.DetailedHTMLProps<HTMLButtonElement, HTMLElement>;
      input: React.DetailedHTMLProps<HTMLInputElement, HTMLInputElement>;
      textarea: React.DetailedHTMLProps<HTMLTextAreaElement, HTMLTextAreaElement>;
      a: React.DetailedHTMLProps<HTMLAnchorElement, HTMLElement>;
      form: React.DetailedHTMLProps<HTMLFormElement, HTMLElement>;
      img: React.DetailedHTMLProps<HTMLImageElement, HTMLImageElement>;
      h1: React.DetailedHTMLProps<HTMLHeadingElement, HTMLElement>;
      h2: React.DetailedHTMLProps<HTMLHeadingElement, HTMLElement>;
      h3: React.DetailedHTMLProps<HTMLHeadingElement, HTMLElement>;
      p: React.DetailedHTMLProps<HTMLParagraphElement, HTMLElement>;
      ul: React.DetailedHTMLProps<HTMLUListElement, HTMLElement>;
      li: React.DetailedHTMLProps<HTMLLIElement, HTMLElement>;
      svg: React.SVGProps<SVGSVGElement>;
      path: React.SVGProps<SVGPathElement>;
      circle: React.SVGProps<SVGCircleElement>;
      [name: string]: any;
    }
  }

  export interface ElementAttributes {}
  export interface ElementChildrenAttribute {}
  export interface IntrinsicAttributes extends React.Attributes {}
  export interface IntrinsicClassAttributes<T> extends React.ClassAttributes<T> {}
  export interface IntrinsicElements extends JSX.IntrinsicElements {}
}

declare module 'react/jsx-runtime' {
  export namespace JSX {
    export interface Element extends React.ReactElement {}
    export interface ElementClass extends React.ReactElement {}
    export interface ElementAttributes extends React.Attributes {}
    export interface ElementChildrenAttribute extends React.Attributes {}
    export interface IntrinsicElements extends JSX.IntrinsicElements {}
    export interface IntrinsicAttributes extends React.Attributes {}
    export interface IntrinsicClassAttributes<T> extends React.ClassAttributes<T> {}
  }
  export const Fragment: React.Fragment;
  export const jsx: (type: any, props: any, key: any) => React.ReactElement;
  export const jsxs: (type: any, props: any, key: any) => React.ReactElement;
}

declare module 'react/jsx-runtime' {
  export namespace JSX {
    export interface Element extends React.ReactElement {}
    export interface ElementClass extends React.ReactElement {}
    export interface ElementAttributes extends React.Attributes {}
    export interface ElementChildrenAttribute extends React.Attributes {}
    export interface IntrinsicElements extends JSX.IntrinsicElements {}
    export interface IntrinsicAttributes extends React.Attributes {}
    export interface IntrinsicClassAttributes<T> extends React.ClassAttributes<T> {}
  }
  export const Fragment: React.Fragment;
  export const jsx: (type: any, props: any, key: any) => React.ReactElement;
  export const jsxs: (type: any, props: any, key: any) => React.ReactElement;
}
