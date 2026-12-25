// Just enough of React to call a component and look at what it returns.
export const createElement = (type, props, ...children) => ({
  type,
  props: { ...props },
  children: children.flat().filter((child) => child != null),
})
export const forwardRef = (render) => (props) => render(props, props.ref)
export const memo = (component) => component
