import { TranslationRequest } from '../types';

/**
 * Translation Service
 * Uses free Google Translate API for real-time translation
 */
export class TranslationService {
  constructor() {
    console.log('✅ Translation service initialized (Google Translate)');
  }

  /**
   * Translate text using free Google Translate API
   */
  async translateText(request: TranslationRequest): Promise<string> {
    const { text, targetLanguage, sourceLanguage } = request;

    // Map language codes for Google Translate
    const sourceLang = sourceLanguage || 'auto';
    const targetLang = targetLanguage === 'zh' ? 'zh-CN' : targetLanguage;

    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Translation API error: ${response.status}`);
      }

      const data: any = await response.json();
      
      // Extract translated text from response
      // Response format: [[["translated text","original text",null,null,10]],null,"en",...]
      if (data && data[0] && Array.isArray(data[0])) {
        const translatedText = data[0]
          .map((item: any[]) => item[0])
          .filter(Boolean)
          .join('');
        return translatedText || text;
      }

      return text;
    } catch (error) {
      console.error('Translation error:', error);
      // Return original text as fallback
      return text;
    }
  }

  /**
   * Translate text to multiple languages sequentially
   * For 1-on-1 chat, this is typically just 1 translation
   */
  async translateToMultipleLanguages(
    text: string,
    sourceLanguage: string,
    targetLanguages: string[]
  ): Promise<Record<string, string>> {
    const translations: Record<string, string> = {};
    
    // Original text in source language
    translations[sourceLanguage] = text;

    // Filter out source language and translate sequentially
    const langsToTranslate = targetLanguages.filter(lang => lang !== sourceLanguage);
    
    for (const targetLang of langsToTranslate) {
      const translated = await this.translateText({
        text,
        targetLanguage: targetLang,
        sourceLanguage,
      });
      translations[targetLang] = translated;
    }

    return translations;
  }

  /**
   * Check if translation service is configured and working
   */
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.translateText({
        text: 'Hello',
        targetLanguage: 'es',
        sourceLanguage: 'en',
      });
      return result !== 'Hello'; // Should be "Hola"
    } catch (error) {
      console.error('Translation service health check failed:', error);
      return false;
    }
  }
}

export const translationService = new TranslationService();
