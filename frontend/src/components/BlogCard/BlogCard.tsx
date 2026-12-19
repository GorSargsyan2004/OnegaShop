import styles from './BlogCard.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { motion } from 'framer-motion';

interface BlogCardProps {
  title: string;
  excerpt: string;
  date: string;
  imageIcon: string;
  onClick?: () => void;
}

const BlogCard: React.FC<BlogCardProps> = ({ title, excerpt, date, imageIcon, onClick }) => {
  const { lang } = useLanguage();
  

  return (
    <motion.article 
      className={styles.card}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      whileHover={{ y: -8 }}
      onClick={onClick}
    >
      <div className={styles.imageArea}>
        <span style={{ fontSize: '3.5rem' }}>{imageIcon}</span>
      </div>
      <div className={styles.content}>
        <span className={styles.date}>{date}</span>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.excerpt}>{excerpt}</p>
      </div>
    </motion.article>
  );
};

export default BlogCard;
