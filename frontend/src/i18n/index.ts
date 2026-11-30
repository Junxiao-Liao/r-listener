import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import zh from './zh.json';
import { detectInitialLanguage, persistLanguage } from './language';

const initialLanguage = detectInitialLanguage();
document.documentElement.lang = initialLanguage;

void i18n.use(initReactI18next).init({
	resources: {
		en: { translation: en },
		zh: { translation: zh }
	},
	lng: initialLanguage,
	fallbackLng: 'en',
	interpolation: {
		escapeValue: false
	},
	returnNull: false
});

i18n.on('languageChanged', (language) => {
	if (language === 'en' || language === 'zh') persistLanguage(language);
});

export function setLanguage(language: 'en' | 'zh') {
	void i18n.changeLanguage(language);
}

export default i18n;
