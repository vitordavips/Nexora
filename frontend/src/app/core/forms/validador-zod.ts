import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import type { ZodType } from 'zod';

/** Reaproveita no formulário o mesmo schema Zod que a API valida (packages/shared). */
export function validadorZod(schema: ZodType): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const r = schema.safeParse(controle.value);
    return r.success ? null : { zod: r.error.issues[0]?.message ?? 'Valor inválido' };
  };
}

export function mensagemZod(controle: AbstractControl): string {
  return (controle.errors?.['zod'] as string | undefined) ?? '';
}
