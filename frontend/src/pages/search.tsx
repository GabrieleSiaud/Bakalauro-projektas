
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import "../styles/App.css";
import "../styles/user.css";

interface Teacher {
    id: number;
    vardas: string;
    pavarde: string;
    sekamas: boolean;
}

function Search() {
    const { naudotojas, kraunama } = useNaudotojas();

    const [paieska, setPaieska] = useState("");
    const [mokytojai, setMokytojai] = useState<Teacher[]>([]);
    const [rezultataiKraunami, setRezultataiKraunami] = useState(false);
    const [klaida, setKlaida] = useState("");
    const [veiksmas, setVeiksmas] = useState<number | null>(null);

    // Mokytojų paieška arba sąrašo gavimas.
    const ieskotiMokytoju = async (paieskosTekstas = paieska) => {
        setRezultataiKraunami(true);
        setKlaida("");

        try {
            const response = await fetch(
                `http://localhost:8080/api/teachers?search=${encodeURIComponent(paieskosTekstas.trim())}`,
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            if (!response.ok) {
                throw new Error("Nepavyko gauti mokytojų sąrašo.");
            }

            const data = await response.json();
            setMokytojai(data.mokytojai || []);

        } catch (error) {
            console.error("Mokytojų paieškos klaida:", error);
            setKlaida("Nepavyko įkelti mokytojų. Bandykite dar kartą.");
        } finally {
            setRezultataiKraunami(false);
        }
    };

    // Pirmą kartą atidarius puslapį gaunami sekami arba siūlomi mokytojai.
    useEffect(() => {
        if (naudotojas) {
            ieskotiMokytoju("");
        }
    }, [naudotojas]);

    // Sekimo keitimas.
    const keistiSekima = async (mokytojas: Teacher) => {
        setVeiksmas(mokytojas.id);
        setKlaida("");

        try {
            const response = await fetch(
                `http://localhost:8080/api/teachers/${mokytojas.id}/follow`,
                {
                    method: mokytojas.sekamas ? "DELETE" : "POST",
                    credentials: "include",
                }
            );

            if (!response.ok) {
                throw new Error("Nepavyko pakeisti sekimo.");
            }

            // Atnaujinamas sąrašas pagal naują sekimo būseną.
            await ieskotiMokytoju(paieska);

        } catch (error) {
            console.error("Sekimo klaida:", error);
            setKlaida("Nepavyko pakeisti sekimo. Bandykite dar kartą.");
        } finally {
            setVeiksmas(null);
        }
    };

    if (kraunama || !naudotojas) {
        return <p>Įkeliama profilio informacija...</p>;
    }

    // Nustatoma, kokį sąrašą rodyti.
    const arVykdomaPaieska = paieska.trim().length > 0;
    const arYraSekamu = mokytojai.some((m) => m.sekamas);

    const antraste = arVykdomaPaieska
        ? "Paieškos rezultatai"
        : arYraSekamu
            ? "Sekami mokytojai"
            : "Siūlomi mokytojai";

    return (
        <>
            <header className="header">
                <Link to="/student" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p className="greetings">
                    Sveiki sugrįžę, {naudotojas.vardas}!
                </p>
            </header>

            <main className="dashboard">
                <aside className="side-menu">
                    <Link to="/student" className="menu-link">
                        Pagrindinis
                    </Link>

                    <Link to="/theoryRead" className="menu-link">
                        Teorinė medžiaga
                    </Link>

                    <Link to="/testRead" className="menu-link">
                        Testai
                    </Link>

                    <Link to="/progress" className="menu-link">
                        Pažangos stebėjimas
                    </Link>

                    <Link
                        to="/search"
                        className="menu-link"
                        style={{ fontWeight: "bold", color: "#8E3EE6" }}
                    >
                        Mokytojai
                    </Link>

                    <Link to="/profile" className="menu-link">
                        Profilis
                    </Link>

                    <Link to="/" className="menu-link logout">
                        Atsijungti
                    </Link>
                </aside>

                <section className="teacher-search">
                    <h2>Mokytojų paieška</h2>

                    <p className="results-description">
                        Ieškokite mokytojų ir sekite juos, kad galėtumėte
                        lengviau rasti jų kuriamą mokymosi medžiagą.
                    </p>

                    <form
                        className="teacher-search-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            ieskotiMokytoju();
                        }}
                    >
                        <input
                            type="text"
                            placeholder="Įveskite mokytojo vardą arba pavardę..."
                            value={paieska}
                            onChange={(e) => setPaieska(e.target.value)}
                        />

                        <button
                            type="submit"
                            disabled={rezultataiKraunami}
                        >
                            Ieškoti
                        </button>

                        {paieska && (
                            <button
                                type="button"
                                className="clear-search-button"
                                onClick={() => {
                                    setPaieska("");
                                    ieskotiMokytoju("");
                                }}
                            >
                                Išvalyti
                            </button>
                        )}
                    </form>

                    {klaida && (
                        <p className="search-error">{klaida}</p>
                    )}

                    <div className="teacher-search-results">
                        <h3>{antraste}</h3>

                        {rezultataiKraunami ? (
                            <p>Ieškoma mokytojų...</p>
                        ) : mokytojai.length === 0 ? (
                            <p>
                                {arVykdomaPaieska
                                    ? "Pagal šią paiešką mokytojų nerasta."
                                    : "Kol kas nėra mokytojų, kuriuos būtų galima parodyti."}
                            </p>
                        ) : (
                            mokytojai.map((mokytojas) => (
                                <div
                                    className="teacher-search-item"
                                    key={mokytojas.id}
                                >
                                    <div className="teacher-search-info">
                                        <div className="teacher-avatar">
                                            {mokytojas.vardas.charAt(0).toUpperCase()}
                                        </div>

                                        <div>
                                            <Link
                                                to={`/teacherProfile/${mokytojas.id}`}
                                                className="teacher-profile-link"
                                            >
                                                <h4>
                                                    {mokytojas.vardas}{" "}
                                                    {mokytojas.pavarde}
                                                </h4>
                                            </Link>

                                            <span>Mokytojas</span>
                                        </div>
                                    </div>

                                    <button
                                        className={
                                            mokytojas.sekamas
                                                ? "unfollow-button"
                                                : "follow-button"
                                        }
                                        onClick={() =>
                                            keistiSekima(mokytojas)
                                        }
                                        disabled={veiksmas === mokytojas.id}
                                    >
                                        {veiksmas === mokytojas.id
                                            ? "Palaukite..."
                                            : mokytojas.sekamas
                                                ? "Nebesekti"
                                                : "Sekti"}
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </main>

            <footer className="footer">
                <Link to="/student" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p>© 2026 Šaltinis. Mokykis ir siek daugiau.</p>
            </footer>
        </>
    );
}

export default Search;
