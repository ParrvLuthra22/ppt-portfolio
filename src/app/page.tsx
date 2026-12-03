import { profile } from "@/content";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.stage}>
      <h1 className={styles.name}>{profile.name}</h1>
    </main>
  );
}
