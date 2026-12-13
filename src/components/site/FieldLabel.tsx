/** The label of a mandatory field: its text and an asterisk. The input's own `required`
 *  carries the meaning for assistive technology, so the mark is decorative. */
export default function FieldLabel({ htmlFor, children }: { htmlFor: string; children: string }) {
  return <label htmlFor={htmlFor}>{children}{children ? <span aria-hidden="true"> *</span> : null}</label>;
}
