import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navigation } from "../components/Navigation";
import { Profile } from "../types/Types";

export default function ProfileScreen() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<Profile>();
    const [altProfile, setAltProfile] = useState<Profile>();

    const fetchProfile = async () => {
        return fetch("/backend/profile")
            .then((response) => {
            setLoading(false);
            return response.json();
            })
            .catch((error) => {
            console.error('Ошибка загрузки рецептов:', error);
            setLoading(false);
            });
    };

    useEffect(() => {
        if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") === null) {
            requestLogin();
            return;
        }
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const data = await fetchProfile();
            setProfile(data);
            setAltProfile(data);
        } catch (error) {
            console.error('Ошибка загрузки рецептов:', error);
        } finally {
            setLoading(false);
        }
    };

    const requestLogin = () => {
        navigate("/login?redirect=/profile");
    };

    const updateProfile = async () => {
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(altProfile)
        };
        const status = await fetch('/backend/profile', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.update_flag === 0) {
            alert("Не удалось обновить данные профиля");
            return;
        }
    };

    const logout = async () => {
        const requestOptions = {
            method: 'POST'
        };
        const status = await fetch('/backend/logout', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.exit_flag === 0) {
            alert("Не удалось выйти из профиля");
            return;
        }
        requestLogin();
    };

    if (loading) {
        return (
        <div className="loading-container">
            <div className="spinner"></div>
        </div>
        );
    }

    return (
        <div className="container">
            <header className="header">
            <h1 className="header-title">Профиль</h1>
            </header>
            <main className="profile-page">
                <input id="profile-name"
                    type="text"
                    value={altProfile?.name || "Пользователь"}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, name: e.target.value};
                        }
                        return oldProfile;
                    })}/>
                <input id="profile-birthday"
                    type="date"
                    value={altProfile?.birthday || ""}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, birthday: e.target.value};
                        }
                        return oldProfile;
                    })}/>
                <fieldset>
                    <legend>Пол</legend>
                    <label>
                        <input id="profile-sex-male"
                            name="sex"
                            type="radio"
                            checked={altProfile?.sex || true}
                            onChange={() => setAltProfile((oldProfile) => {
                                if (oldProfile !== undefined) {
                                    return {...oldProfile, sex: true};
                                }
                                return oldProfile;
                            })}/>
                        Мужской
                    </label>
                    <label>
                        <input id="profile-sex-female"
                            name="sex"
                            type="radio"
                            checked={!altProfile?.sex || false}
                            onChange={() => setAltProfile((oldProfile) => {
                                if (oldProfile !== undefined) {
                                    return {...oldProfile, sex: false};
                                }
                                return oldProfile;
                            })}/>
                        Женский
                    </label>
                </fieldset>
                <input id="profile-height"
                    type="number"
                    value={altProfile?.height || 175}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, height: Number.parseInt(e.target.value)};
                        }
                        return oldProfile;
                    })}/>
                <input id="profile-weight"
                    type="number"
                    value={altProfile?.weight || 75}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, weight: Number.parseInt(e.target.value)};
                        }
                        return oldProfile;
                    })}/>
                <input id="profile-email"
                    hidden={true}
                    type="email"
                    value={altProfile?.email || ""}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, email: e.target.value};
                        }
                        return oldProfile;
                    })}/>
                <button id="btn-reset-profile"
                    disabled={JSON.stringify(profile) == JSON.stringify(altProfile)}
                    onClick={() => setAltProfile(profile)}>Отменить изменения</button>
                <button id="btn-update-profile"
                    disabled={JSON.stringify(profile) == JSON.stringify(altProfile)}
                    onClick={updateProfile}>Сохранить изменения</button>
                <button id="btn-logout"
                    onClick={logout}>Выйти</button>
            </main>
            <Navigation />
        </div>
    );
}