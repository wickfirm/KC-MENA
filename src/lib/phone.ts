/** A phone number worth contacting back: at least six digits once spaces, brackets and dashes are ignored. */
export function hasPhoneNumber(phone: string | null | undefined): boolean {
  return (phone?.match(/\d/g)?.length ?? 0) >= 6;
}
