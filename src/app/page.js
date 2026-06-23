import Header from '../components/Header/Header';
import ChatWindow from '../components/Chat/ChatWindow';
import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.main}>
      <Header />
      <div className={styles.content}>
        <ChatWindow />
      </div>
    </main>
  );
}
