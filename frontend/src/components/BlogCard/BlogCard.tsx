import styles from './BlogCard.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { motion } from 'framer-motion';

interface BlogCardProps {
  title: string;
  excerpt: string;
  date: string;
  imageIcon: string;
}

const BlogCard: React.FC<BlogCardProps> = ({ title, excerpt, date, imageIcon }) => {
  const { lang } = useLanguage();
  
  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': { readArticle: 'Read Article' },
      'ru': { readArticle: 'Читать статью' },
      'arm': { readArticle: 'Կարդալ հոդվածը' }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  return (
    <motion.article 
      className={styles.card}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      whileHover={{ y: -8 }}
    >
      <div className={styles.imageArea}>
        <span style={{ fontSize: '3.5rem' }}>{imageIcon}</span>
      </div>
      <div className={styles.content}>
        <span className={styles.date}>{date}</span>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.excerpt}>{excerpt}</p>
        <div className={styles.readMore}>
          {getTranslation('readArticle')} <span>→</span>
        </div>
      </div>
    </motion.article>
  );
};

export default BlogCard;
