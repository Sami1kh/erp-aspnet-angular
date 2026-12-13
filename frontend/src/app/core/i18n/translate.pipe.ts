import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguageService } from './language.service';

/**
 * Usage in templates: {{ 'dashboard' | translate }}
 * Impure on purpose: re-evaluates on change detection so switching the
 * language signal re-renders translated strings immediately.
 */
@Pipe({
  name: 'translate',
  standalone: true,
  pure: false
})
export class TranslatePipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(key: string): string {
    return this.language.t(key);
  }
}
