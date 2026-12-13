package database;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import javax.sql.rowset.CachedRowSet;
import javax.sql.rowset.RowSetFactory;
import javax.sql.rowset.RowSetProvider;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.lang3.tuple.Pair;
import org.apache.tomcat.jdbc.pool.DataSource;
import org.apache.tomcat.jdbc.pool.PoolProperties;

import tinderBack.Diet;
import tinderBack.DietInfo;
import tinderBack.FoodTag;
import tinderBack.Ingredient;
import tinderBack.DietUpdate;
import tinderBack.Profile;
import tinderBack.Recipe;

import java.sql.Connection;

/**
 * Сервис работы с базой данных
 */
public class DatabaseService {	
	/**
	 * Запрос получения рецепта
	 */
	private static final String QUERY_GET_RECIPE = 
			"""
			SELECT r.*
				,fur.user_id IS NOT NULL AS favorite
			FROM recipes r 
				LEFT JOIN favorites_users_recipes fur ON fur.recipe_id = r.id AND fur.user_id = ?
			WHERE r.id = ?;
			""";
	
	/**
	 * Получить ингредиенты рецепта
	 */
	private static final String QUERY_GET_RECIPE_INGREDIENTS = 
			"""
			SELECT i.*
				,ri.amount AS amount
			FROM ingredients i 
				INNER JOIN recipes_ingredients ri ON ri.ingredient_id = i.id 
			WHERE ri.recipe_id = ?;
			""";
	
	/**
	 * Получить теги рецепта
	 */
	private static final String QUERY_GET_RECIPE_TAGS = 
			"""
			SELECT t.* 
			FROM tags t 
				INNER JOIN recipes_tags rt ON rt.tag_id = t.id 
			WHERE rt.recipe_id = ?;
			""";
	
	/**
	 * Запрос получения рецептов по условиям
	 */
	private static final String QUERY_GET_RECIPES_UNDER_CONDITIONS = 
			"""
			SELECT r.*
				,fur.user_id IS NOT NULL AS favorite			
			FROM recipes r 
				INNER JOIN recipes_tags rt ON r.id = rt.recipe_id 
				INNER JOIN recipes_ingredients ri ON r.id = ri.recipe_id 
				LEFT JOIN tempered_tokens_recipes ttr ON ttr.recipe_id = r.id AND ttr.tempered_datetime > datetime("now", "-1 day") AND ttr.token = ?
				LEFT JOIN favorites_users_recipes fur ON fur.recipe_id = r.id AND fur.user_id = ?
			GROUP BY r.id 
			HAVING COUNT(DISTINCT IIF(rt.tag_id IN (%s), rt.tag_id, NULL)) = ? 
				AND COUNT(DISTINCT IIF(rt.tag_id IN (%s), rt.tag_id, NULL)) = 0 
				AND COUNT(DISTINCT IIF(ri.ingredient_id IN (%s), ri.ingredient_id, NULL)) = ?
				AND COUNT(DISTINCT IIF(ri.ingredient_id IN (%s), ri.ingredient_id, NULL)) = 0
				%s
			ORDER BY r.id ASC
			LIMIT ? OFFSET ?;
			""";
	
	/**
	 * Запрос получения всех ингредиентов
	 */
	private static final String QUERY_GET_ALL_INGREDIENTS = 
			"""
			SELECT *
				,0 AS amount
			FROM ingredients
			ORDER BY name ASC;
			""";

	/**
	 * Запрос получения всех тегов
	 */
	private static final String QUERY_GET_ALL_TAGS = 
			"""
			SELECT * 
			FROM tags
			ORDER BY name ASC;
			""";

	/**
	 * Запрос получения ингредиентов, исключённых пользователем
	 */
	private static final String QUERY_GET_USERS_EXC_INGREDIENTS = """
			SELECT i.id
				,i.name
			FROM excluded_users_ingredients excui
				INNER JOIN ingredients i ON i.id = excui.ingredient_id
			WHERE excui.user_id = ?
			""";
	
	/**
	 * Запрос получения тегов, исключённых пользователем
	 */
	private static final String QUERY_GET_USERS_EXC_TAGS = """
			SELECT t.*
			FROM excluded_users_tags excut
				INNER JOIN tags t ON t.id = excut.tag_id
			WHERE excut.user_id = ?
			""";
	
	/**
	 * Запрос получения ингредиентов, исключённых пользователем
	 */
	private static final String QUERY_GET_USERS_INC_INGREDIENTS = """
			SELECT i.id
				,i.name
			FROM included_users_ingredients incui
				INNER JOIN ingredients i ON i.id = incui.ingredient_id
			WHERE incui.user_id = ?
			""";
	
	/**
	 * Запрос получения тегов, исключённых пользователем
	 */
	private static final String QUERY_GET_USERS_INC_TAGS = """
			SELECT t.*
			FROM included_users_tags incut
				INNER JOIN tags t ON t.id = incut.tag_id
			WHERE incut.user_id = ?
			""";
	
	/**
	 * Запрос удаления тегов, исключённых пользователем
	 */
	private static final String QUERY_DELETE_USERS_EXC_INGS = """
			DELETE FROM excluded_users_ingredients
			WHERE user_id = ?;
			""";
	
	/**
	 * Запрос удаления тегов, исключённых пользователем
	 */
	private static final String QUERY_DELETE_USERS_EXC_TAGS = """
			DELETE FROM excluded_users_tags
			WHERE user_id = ?;
			""";
	
	/**
	 * Запрос удаления тегов, исключённых пользователем
	 */
	private static final String QUERY_DELETE_USERS_INC_INGS = """
			DELETE FROM included_users_ingredients
			WHERE user_id = ?;
			""";
	
	/**
	 * Запрос удаления тегов, исключённых пользователем
	 */
	private static final String QUERY_DELETE_USERS_INC_TAGS = """
			DELETE FROM included_users_tags
			WHERE user_id = ?;
			""";
	
	/**
	 * Запрос установки ингредиентов, исключённых пользователем
	 */
	private static final String QUERY_SET_USERS_EXC_INGREDIENTS = """
			INSERT OR IGNORE INTO excluded_users_ingredients(user_id, ingredient_id)
			VALUES %s;
			""";
	
	/**
	 * Запрос установки тегов, исключённых пользователем
	 */
	private static final String QUERY_SET_USERS_EXC_TAGS = """
			INSERT OR IGNORE INTO excluded_users_tags(user_id, tag_id)
			VALUES %s;
			""";
	
	/**
	 * Запрос установки ингредиентов, исключённых пользователем
	 */
	private static final String QUERY_SET_USERS_INC_INGREDIENTS = """
			INSERT OR IGNORE INTO included_users_ingredients(user_id, ingredient_id)
			VALUES %s;
			""";
	
	/**
	 * Запрос установки тегов, исключённых пользователем
	 */
	private static final String QUERY_SET_USERS_INC_TAGS = """
			INSERT OR IGNORE INTO included_users_tags(user_id, tag_id)
			VALUES %s;
			""";

	/**
	 * Запрос получения пользователя по токену
	 */
	private static final String QUERY_GET_USER_BY_TOKEN = """
			SELECT user_id
			FROM tokens
			WHERE token = ?
				AND expiration_datetime > datetime('now')
			ORDER BY expiration_datetime DESC
			LIMIT 1;
			""";

	/**
	 * Запрос получения избранных рецептов пользователя
	 */
	private static final String QUERY_GET_USER_FAVORITES = """
			SELECT r.*, 1 AS favorite
			FROM recipes r
				INNER JOIN favorites_users_recipes fur ON fur.recipe_id = r.id
			WHERE fur.user_id = ?
			LIMIT ? OFFSET ?;
			""";

	/**
	 * Запрос добавления рецепта в избранные пользователя
	 */
	private static final String QUERY_ADD_USER_FAVORITE = """
			INSERT OR IGNORE INTO favorites_users_recipes(user_id, recipe_id)
			VALUES (?, ?);
			""";
	
	/**
	 * Запрос удаления рецепта из избранных пользователя
	 */
	private static final String QUERY_REMOVE_USER_FAVORITE = """
			DELETE FROM favorites_users_recipes
			WHERE user_id = ?
				AND recipe_id = ?;
			""";

	/**
	 * Запрос добавления рецепта в заглушённые пользователя
	 */
	private static final String QUERY_ADD_RECIPE_TEMPERED = """
			INSERT INTO tempered_tokens_recipes(token, recipe_id, tempered_datetime)
			VALUES (?, ?, datetime('now'));
			""";
	
	/**
	 * Запрос добавления рецепта в заглушённые пользователя
	 */
	private static final String QUERY_RESET_TOKEN_TEMPERED = """
			DELETE FROM tempered_tokens_recipes
			WHERE token = ?;
			""";

	/**
	 * Запрос добавления пользователя
	 */
	private static final String QUERY_ADD_USER = """
			INSERT OR IGNORE INTO users(login, pass_hash)
			VALUES (?, ?);
			""";

	/**
	 * Запрос получения профиля
	 */
	private static final String QUERY_GET_PROFILE = """
			SELECT *
			FROM users
			WHERE id = ?;
			""";
	
	/**
	 * Запрос обновления пользователя
	 */
	private static final String QUERY_UPDATE_PROFILE = """
			UPDATE users
			SET name = ?
				,birthdate = ?
				,sex = ?
				,height = ?
				,weight = ?
				,email = ?
			WHERE id = ?;
			""";
	
	/**
	 * Запрос получения идентификатора и хеша пароля пользователя
	 */
	private static final String QUERY_GET_USER_ID_PASS = """
			SELECT id
				,pass_hash
			FROM users
			WHERE login = ?;
			""";

	/**
	 * Запрос добавления токена
	 */
	private static final String QUERY_ADD_TOKEN = """
			INSERT INTO tokens(token, user_id, expiration_datetime)
			VALUES (?, ?, datetime('now', '%d seconds'));
			""";

	/**
	 * Запрос удаления токена
	 */
	private static final String QUERY_REMOVE_TOKEN = """
			DELETE FROM tokens
			WHERE token = ?;
			""";

	/**
	 * Запрос обновления имён приёмов пищи
	 */
	private static final String QUERY_UPDATE_MEALS_NAMES = """
			UPDATE diets
			SET meals_names = ?
			WHERE id = ?
				AND meals_names IS NOT ?; 
			""";

	/**
	 * Запрос вставки тегов в рацион пользователя
	 */
	private static final String QUERY_INSERT_DIET_RECIPES = """
			INSERT INTO diets_recipes(diet_id, day_number, meal_name, recipe_id)
			VALUES (?, ?, ?, ?);
			""";
	
	/**
	 * Запрос удаления тегов из рационов пользователя
	 */
	private static final String QUERY_DELETE_DIET_RECIPES = """
			DELETE FROM diets_recipes
			WHERE rowid = (
				SELECT rowid
				FROM diets_recipes
				WHERE diet_id = ? 
					AND day_number = ? 
					AND meal_name = ? 
					AND recipe_id = ?
				LIMIT 1
			);
			""";

	private static final String QUERY_GET_DIETS_NAMES = """
			SELECT *
			FROM diets
			WHERE user_id = ?
			ORDER BY id;
			""";
	
	private static final String QUERY_GET_DIETS = """
			SELECT dr.*
				,r.*, 1 AS favorite
			FROM diets_recipes dr
				INNER JOIN recipes r ON r.id = dr.recipe_id
				INNER JOIN diets d ON d.id = dr.diet_id AND d.user_id = ?
			WHERE dr.diet_id = ?
			ORDER BY day_number
				,meal_name;
			""";

	private static final String QUERY_CREATE_DIET = """
			INSERT INTO diets (id, user_id, diet_name, days_count, meals_names) 
			VALUES (?, ?, ?, ?, ?)
			ON CONFLICT(id) DO 
			UPDATE SET diet_name = excluded.diet_name,
			    days_count = excluded.days_count,
			    meals_names = excluded.meals_names
			WHERE diets.user_id = excluded.user_id;
			""";
	
	private static final String QUERY_DELETE_DIET_OVERFLOW_RECIPES = """
			DELETE FROM diets_recipes
			WHERE EXISTS (
				SELECT *
				FROM diets
				WHERE id = ?
					AND user_id = ?)
				AND day_number > ? - 1;
			""";

	private static final String QUERY_DELETE_DIET = """
			DELETE FROM diets
			WHERE id = ?
				AND user_id = ?;
			""";
	
	private static final String QUERY_GET_DIET_DAYS_COUNT = """
			SELECT days_count
			FROM diets
			WHERE id = ?
				AND user_id = ?;
			""";
	
	/**
	 * Запрос создания таблицы tags
	 */
	private final static String QUERY_CREATE_TAGS = 
			"""
			CREATE TABLE tags (
				id INTEGER NOT NULL UNIQUE
				,name TEXT NOT NULL UNIQUE
				,PRIMARY KEY(id AUTOINCREMENT)
			);
			""";
	
	/**
	 * Запрос создания таблицы ingredients
	 */
	private final static String QUERY_CREATE_INGREDIENTS = 
			"""
			CREATE TABLE ingredients (
				id INTEGER NOT NULL UNIQUE
				,name TEXT NOT NULL UNIQUE
				,base_cost REAL NOT NULL
				,PRIMARY KEY(id AUTOINCREMENT)
			);
			""";
	
	/**
	 * Запрос создания таблицы recipes
	 */
	private final static String QUERY_CREATE_RECIPES = 
			"""
			CREATE TABLE recipes (
				id INTEGER NOT NULL UNIQUE
				,name TEXT NOT NULL
				,description TEXT
				,instructions TEXT
				,calories REAL NOT NULL DEFAULT 0.0
				,difficulty INTEGER NOT NULL DEFAULT 0
				,cooking_time INTEGER NOT NULL DEFAULT 0
				,rating INTEGER NOT NULL DEFAULT 3
				,PRIMARY KEY(id AUTOINCREMENT)
			);
			""";
	
	/**
	 * Запрос создания таблицы recipes_tags
	 */
	private final static String QUERY_CREATE_RECIPES_TAGS = 
			"""
			CREATE TABLE recipes_tags (
				recipe_id INTEGER NOT NULL
				,tag_id INTEGER NOT NULL
				,PRIMARY KEY(id AUTOINCREMENT)
				,CONSTRAINT fk_rt_recipes FOREIGN KEY(recipe_id) REFERENCES recipes(id)
				,CONSTRAINT fk_rt_tags FOREIGN KEY(tag_id) REFERENCES tags(id)
			);
			""";
	
	/**
	 * Запрос создания таблицы recipes_ingredients
	 */
	private final static String QUERY_CREATE_RECIPES_INGREDIENTS = 
			"""
			CREATE TABLE recipes_ingredients (
				recipe_id INTEGER NOT NULL
				,ingredient_id INTEGER NOT NULL
				,amount INTEGER NOT NULL
				,PRIMARY KEY(id AUTOINCREMENT)
				,CONSTRAINT fk_ri_ingredients FOREIGN KEY(ingredient_id) REFERENCES ingredients(id)
				,CONSTRAINT fk_ri_recipes FOREIGN KEY(recipe_id) REFERENCES recipes(id)
			);
			""";
	
	/**
	 * Запрос пересоздания базы данных
	 */
	private final static String QUERY_RESET_DB = 
			"""
			DROP TABLE IF EXISTS tags;
			DROP TABLE IF EXISTS ingredients;
			DROP TABLE IF EXISTS recipes;
			DROP TABLE IF EXISTS recipes_tags;
			DROP TABLE IF EXISTS recipes_ingredients;
			"""
			+ QUERY_CREATE_TAGS
			+ QUERY_CREATE_INGREDIENTS
			+ QUERY_CREATE_RECIPES
			+ QUERY_CREATE_RECIPES_TAGS
			+ QUERY_CREATE_RECIPES_INGREDIENTS;
	
	/**
	 * Пул соединений с базой данных
	 */
	private final DataSource m_dataSource;
	
	/**
	 * Фабрика для создания RowSet
	 */
	private final RowSetFactory m_factory;
	
	/**
	 * Создать сервис работы с базой данных
	 * @param databaseUrl URI базы данных
	 * @param user имя пользователя
	 * @param password пароль
	 * @throws DBException если не удалось создать фабрику для RowSet
	 * @see RowSetProvider
	 */
	public DatabaseService(String databaseUrl, String user, String password) throws DBException {
		PoolProperties p = new PoolProperties();
		p.setUrl("jdbc:sqlite:" + databaseUrl);
		p.setDriverClassName("org.sqlite.JDBC");
		p.setUsername(user);
		p.setPassword(password);
		m_dataSource = new DataSource();
		m_dataSource.setPoolProperties(p);
		try {
			m_factory = RowSetProvider.newFactory();
		} catch (SQLException e) {
			throw new DBException("Couldn't create RowSetFactory: " + e.getMessage());
		}
	}
	
	/**
	 * Получить рецепт по идентификатору
	 * @param recipeId идентификатор рецепта
	 * @return экземпляр Recipe, если рецепт есть, иначе null
	 * @throws DBException если произошла ошибка при работе с базой данных
	 * @see Recipe
	 */
	public Recipe getRecipe(int recipeId, int userId) throws DBException {
		CachedRowSet res = queryRecFromDB(recipeId, userId);
		try {
			if (res.next()) {
				return getRecipeFromResult(res);
			}
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
		return null;
	}
	
	/**
	 * Получить список ингредиентов, использующихся в рецепте
	 * @param recipeId идентификатор рецепта
	 * @return неизменяемый список экземпляров Ingredient, если их нет, то пустой список
	 * @throws DBException если произошла ошибка при работе с базой данных
	 * @see Ingredient
	 */
	public Set<Ingredient> getIngredientsByRecipe(int recipeId) throws DBException {
		CachedRowSet res = queryIngsFromDBByRec(recipeId);
		try {
			Set<Ingredient> ingredients = new HashSet<Ingredient>();
			while (res.next()) {
				ingredients.add(getIngredientFromResult(res));
			}
			return Set.copyOf(ingredients);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * Получить список тегов, которыми отмечен рецепт
	 * @param recipeId идентификатор рецепта
	 * @return неизменяемый список экземпляров FoodTag, если их нет, то пустой список
	 * @throws DBException если произошла ошибка при работе с базой данных
	 * @see FoodTag
	 */
	public Set<FoodTag> getTagsByRecipe(int recipeId) throws DBException {
		CachedRowSet res = queryTagsFromDBByRec(recipeId);
		try {
			Set<FoodTag> tags = new HashSet<FoodTag>();
			while (res.next()) {
				tags.add(getTagFromResult(res));
			}
			return Set.copyOf(tags);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * Получить список рецептов, соответствующих условиям, со смещением от начала
	 * @param count максимальное количество
	 * @param offset смещение относительно начала
	 * @param tagsIdsInclude идентификаторы тегов, которыми должны обладать рецепты
	 * @param tagsIdsExclude идентификаторы тегов, которыми не должны обладать рецепты
	 * @param ingredientsIdsInclude идентификаторы ингредиентов, которые должны быть в рецептах
	 * @param ingredientsIdsExclude идентификаторы ингредиентов, которых не должно быть в рецептах
	 * @return неизменяемый список экземпляров Recipe, если их нет, то пустой список
	 * @throws DBException если произошла ошибка при работе с базой данных
	 * @see Recipe
	 */
	public List<Recipe> getRecipesByTagsWithOffset(int count, int offset,
			Set<Integer> tagsIdsInclude, Set<Integer> tagsIdsExclude,
			Set<Integer> ingredientsIdsInclude, Set<Integer> ingredientsIdsExclude,
			String token, int userId, boolean doTempered) throws DBException {
		CachedRowSet res = queryRecsFromDBUndConds(count, offset, 
				tagsIdsInclude, tagsIdsExclude, 
				ingredientsIdsInclude, ingredientsIdsExclude, 
				token, userId, doTempered);
		try {
			List<Recipe> recipes = new ArrayList<Recipe>();
			while (res.next()) {
				recipes.add(getRecipeFromResult(res));
			}
			return List.copyOf(recipes);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}
	
	/**
	 * Получить список всех ингредиентов, отсортированных в лексикографическом порядке
	 * @return неизменяемый список экземпляров Ingredient, никогда не возвращает null
	 * @throws DBException если произошла ошибка при работе с базой данных
	 * @see Ingredient
	 */
	public List<Ingredient> getAllIngredients() throws DBException {
		CachedRowSet res = queryAllIngsFromDB();
		try {
			List<Ingredient> tags = new ArrayList<Ingredient>();
			while (res.next()) {
				tags.add(getIngredientFromResult(res));
			}
			return List.copyOf(tags);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}
	
	/**
	 * Получить список всех тегов, отсортированных в лексикографическом порядке
	 * @return неизменяемый список экземпляров FoodTag, никогда не возвращает null
	 * @throws DBException если произошла ошибка при работе с базой данных
	 * @see FoodTag
	 */
	public List<FoodTag> getAllTags() throws DBException {
		CachedRowSet res = queryAllTagsFromDB();
		try {
			List<FoodTag> tags = new ArrayList<FoodTag>();
			while (res.next()) {
				tags.add(getTagFromResult(res));
			}
			return List.copyOf(tags);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * Получить все рационы пользователя
	 * @param dietId
	 * @return
	 * @throws DBException 
	 */
	public List<DietInfo> getUserDiets(int userId) throws DBException {
		CachedRowSet res = queryAllDietsFromDB(userId);
		try {
			List<DietInfo> dietsInfo = new ArrayList<DietInfo>();
			while (res.next()) {
				dietsInfo.add(new DietInfo(
						res.getInt("id"),
						res.getString("diet_name"),
						res.getInt("days_count"),
						res.getString("meals_names")));
			}
			return List.copyOf(dietsInfo);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}
	
	/**
	 * Получить рацион
	 * @param dietId
	 * @return
	 * @throws DBException 
	 */
	public Diet getDiet(int userId, int dietId) throws DBException {
		int dayNumber = queryDietDaysCountFromDB(userId, dietId);
		if (dayNumber != 0) {
			CachedRowSet res = queryDietFromDB(userId, dietId);
			try {
				List<Map<String, List<Recipe>>> dayDiets = new ArrayList<Map<String, List<Recipe>>>();
				for (int i = 0; i < dayNumber; ++i) {
					dayDiets.add(new HashMap<String, List<Recipe>>());
				}
				List<Recipe> curRecipes;
				while (res.next()) {
					int day = res.getInt("day_number");
					String mealName = res.getString("meal_name");
					curRecipes = dayDiets.get(day).get(mealName);
					if (curRecipes == null) {
						curRecipes = new ArrayList<Recipe>();
						dayDiets.get(day).put(mealName, curRecipes);
					}
					curRecipes.add(getRecipeFromResult(res));
				}
				return new Diet(List.copyOf(dayDiets));
			} catch (SQLException e) {
				throw new DBException("Error during data reading: " + e.getMessage());
			}
		}
		return null;
	}
	
	/**
	 * Создать новый рацион пользователя
	 * @param uid
	 * @param name
	 * @param daysCount
	 * @return
	 * @throws DBException 
	 */
	public int createUserDiet(int userId, int dietId, String name, 
			int daysCount, String mealsNames) throws DBException {
		return queryCreateUserDiet(dietId, userId, name, daysCount, mealsNames);
	}
	/**
	 * Удалить рацион пользователя
	 * @param uid
	 * @param name
	 * @param daysCount
	 * @return
	 * @throws DBException 
	 */
	public boolean deleteUserDiet(int userId, int dietId) throws DBException {
		return queryDeleteUserDiet(userId, dietId);
	}

	/**
	 * Изменить рационы пользователя
	 * @param userId
	 * @param mealsNames
	 * @param deleteRecipes
	 * @param insertRecipes
	 * @throws DBException
	 */
	public boolean setUserDiet(int userId, List<String> mealsNames, 
			DietUpdate dietUpdate, boolean isDelete) throws DBException {
		Diet check = getDiet(userId, dietUpdate.dietId());
		if (check == null) {
			return false;
		}
		queryUpdateMealsNamesInDB(dietUpdate.dietId(), mealsNames);
		if (isDelete) {
			queryDeleteDietRecipesFromDB(dietUpdate);
		} else {
			queryInsertDietRecipesToDB(dietUpdate);
		}
		return true;
	}

	/**
	 * Проверяет токен и возвращает по нему идентификатор пользователя или 0
	 * @param token
	 * @return
	 * @throws DBException
	 */
	public int checkToken(String token) throws DBException {
		CachedRowSet res = queryCheckTokenFromDB(token);
		try {
			if (res.next()) {
				return res.getInt("user_id");
			}
			return 0;
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}
	
	/**
	 * Добавить токен пользователя
	 * @param token
	 * @param userId
	 * @param livingTime
	 * @throws DBException
	 */
	public void addToken(String token, int userId, int livingTimeSeconds) throws DBException {
		queryAddTokenToDB(token, userId, livingTimeSeconds);
	}
	
	/**
	 * Удалить токен пользователя 
	 * @param token
	 */
	public void removeToken(String token) throws DBException {
		queryRemoveTokenFromDB(token);
	}

	/**
	 * По логину возвращает профиль пользователя
	 */
	public Profile getProfile(int userId) throws DBException {
		CachedRowSet res = queryGetProfileFromDB(userId);
		try {
			if (res.next()) {
				return getProfileFromResult(res);
			}
			return null;
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * По логину обновляет запись профиля в бд, по тз в newProfile - все поля заполнены, обновлёнными или старыми данными соответственно
	 */
	public void updateProfile(int userId, Profile newProfile) throws DBException {
		queryUpdateProfileInDB(userId, newProfile.name(), 
				newProfile.birthday(), newProfile.gender(),
				newProfile.height(), newProfile.weight(),
				newProfile.email());
		queryDeleteUserExcTagsFromDB(userId);
		if (newProfile.excTags().size() > 0) {
			queryUpdateUserExcTagsInDB(userId, newProfile.excTags());
		}
		queryDeleteUserExcIngsFromDB(userId);
		if (newProfile.excIngs().size() > 0) {
			queryUpdateUserExcIngsInDB(userId, newProfile.excIngs());
		}
		queryDeleteUserIncTagsFromDB(userId);
		if (newProfile.incTags().size() > 0) {
			queryUpdateUserIncTagsInDB(userId, newProfile.incTags());
		}
		queryDeleteUserIncIngsFromDB(userId);
		if (newProfile.incIngs().size() > 0) {
			queryUpdateUserIncIngsInDB(userId, newProfile.incIngs());
		}		
	}

	/**
	 * Добавляем пользователя, тут могу кидать пустой профиль, но в тз это явно не указано
	 * @param login
	 * @param passwordHash
	 * @throws DBException
	 */
	public boolean addUser(String login, String passwordHash) throws DBException {
		return queryAddUserToDB(login, passwordHash);
	}

	/**
	 * Получить идентификатор пользователя и пароль по логину
	 * @param login
	 * @return
	 * @throws DBException
	 */
	public Pair<Integer, String> getIdPassByLogin(String login) throws DBException {
		CachedRowSet res = queryIdPassFromDB(login);
		try {
			while (res.next()) {
				return Pair.of(res.getInt("id"), res.getString("pass_hash"));
			}
			return null;
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * По логину пользователя возвращает все рецепты из избранных
	 * @param userId
	 * @return
	 * @throws DBException
	 */
	public List<Recipe> getFavorites(int limit, int offset, int userId) throws DBException {
		CachedRowSet res = queryFavoritesFromDB(limit, offset, userId);
		try {
			List<Recipe> favRecipes = new ArrayList<Recipe>();
			while (res.next()) {
				favRecipes.add(getRecipeFromResult(res));
			}
			return List.copyOf(favRecipes);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * Добавляем в избранное
	 * @param userId
	 * @param recipeId
	 * @throws DBException
	 */
	public void addFavorite(int userId, int recipeId) throws DBException {
		queryAddFavoriteToDB(userId, recipeId);
	}

	/**
	 * Удаляем из избранного
	 * @param userId
	 * @param recipeId
	 * @throws DBException
	 */
	public void removeFavorite(int userId, int recipeId) throws DBException {
		queryRemoveFavoriteFromDB(userId, recipeId);
	}

	/**
	 * добавляем Рецепт в "заглушенные"
	 * @param userId
	 * @param recipeId
	 * @throws DBException 
	 */
	public void addTempered(String token, int recipeId) throws DBException {
		queryAddTemperedToDB(token, recipeId);
	}
	
	/**
	 * Очистить "заглушенные"
	 * @param userId
	 * @param recipeId
	 * @throws DBException 
	 */
	public void resetTempered(String token) throws DBException {
		queryResetTemperedFromDB(token);
	}
	
	/**
	 * Получить теги, исключённые пользователем
	 * @param userId
	 * @return
	 * @throws DBException
	 */
	public Set<FoodTag> getUsersExcludedTags(int userId) throws DBException {
		CachedRowSet res = queryUsersExcTagsFromDB(userId);
		try {
			Set<FoodTag> excTags = new HashSet<FoodTag>();
			while (res.next()) {
				excTags.add(getTagFromResult(res));
			}
			return Set.copyOf(excTags);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * Получить ингредиенты, исключённые пользователем
	 * @param userId
	 * @return
	 * @throws DBException
	 */
	public Set<FoodTag> getUsersExcludedIngredients(int userId) throws DBException {
		CachedRowSet res = queryUsersExcIngsFromDB(userId);
		try {
			Set<FoodTag> excIngs = new HashSet<FoodTag>();
			while (res.next()) {
				excIngs.add(getTagFromResult(res));
			}
			return Set.copyOf(excIngs);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}
	
	/**
	 * Получить теги, исключённые пользователем
	 * @param userId
	 * @return
	 * @throws DBException
	 */
	public Set<FoodTag> getUsersIncludedTags(int userId) throws DBException {
		CachedRowSet res = queryUsersIncTagsFromDB(userId);
		try {
			Set<FoodTag> excTags = new HashSet<FoodTag>();
			while (res.next()) {
				excTags.add(getTagFromResult(res));
			}
			return Set.copyOf(excTags);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * Получить ингредиенты, исключённые пользователем
	 * @param userId
	 * @return
	 * @throws DBException
	 */
	public Set<FoodTag> getUsersIncludedIngredients(int userId) throws DBException {
		CachedRowSet res = queryUsersIncIngsFromDB(userId);
		try {
			Set<FoodTag> excIngs = new HashSet<FoodTag>();
			while (res.next()) {
				excIngs.add(getTagFromResult(res));
			}
			return Set.copyOf(excIngs);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}
	
	
	/**
	 * Очистить базу данных
	 * @throws DBException если произошла ошибка при сбросе
	 */
	private void resetDatabase() throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				Statement stmt = conn.createStatement()) {
			try {
				conn.setAutoCommit(false);
				stmt.execute(QUERY_RESET_DB);
				conn.commit();
			} finally {
				conn.rollback();
				conn.setAutoCommit(true);
			}
		} catch (SQLException e) {
			throw new DBException("Couldn't reset database: " + e.getMessage());
		}
	}
	
	/**
	 * Преобразовать строку базы данных в рецепт
	 */
	private Recipe getRecipeFromResult(CachedRowSet res) throws SQLException, DBException {
		int recipeId = res.getInt("id");
		return new Recipe(
				recipeId,
				res.getString("name"),
				res.getString("description"),
				res.getString("instructions"),
				getIngredientsByRecipe(recipeId),
				getTagsByRecipe(recipeId),
				res.getString("image"),
				res.getInt("cooking_time"),
				res.getInt("rating"),
				res.getDouble("calories"),
				res.getDouble("proteins"),
				res.getDouble("fats"),
				res.getDouble("carbs"),
				res.getInt("difficulty"),
				res.getBoolean("favorite"));
	}
	
	/**
	 * Преобразовать строку базы данных в ингредиент
	 */
	private Ingredient getIngredientFromResult(CachedRowSet res) throws SQLException, DBException {
		return new Ingredient(res.getInt("id"),
				res.getString("name"),
				res.getInt("amount"),
				res.getString("measure"));
	}
	
	/**
	 * Преобразовать строку базы данных в тег
	 */
	private FoodTag getTagFromResult(CachedRowSet res) throws SQLException, DBException {
		return new FoodTag(res.getInt("id"),
				res.getString("name"));
	}
	
	/**
	 * Преобразовать строку базы данных в рецепт
	 */
	private Profile getProfileFromResult(CachedRowSet res) throws SQLException, DBException {
		int userId = res.getInt("id");
		return new Profile(
				res.getString("name"),
				res.getString("birthdate"),
				res.getInt("sex") == 1,
				res.getInt("height"),
				res.getInt("weight"),
				res.getString("email"),
				getUsersExcludedTags(userId),
				getUsersExcludedIngredients(userId),
				getUsersIncludedTags(userId),
				getUsersIncludedIngredients(userId));
	}
	
	/**
	 * Получить рецепт из базы данных
	 */
	private CachedRowSet queryRecFromDB(int recipeId, int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_RECIPE)) {
			stmt.setInt(1, userId);
			stmt.setInt(2, recipeId);
			CachedRowSet res = m_factory.createCachedRowSet();
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить ингредиенты рецепта из базы данных
	 */
	private CachedRowSet queryIngsFromDBByRec(int recipeId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_RECIPE_INGREDIENTS)) {
			stmt.setInt(1, recipeId);
			CachedRowSet res = m_factory.createCachedRowSet();
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get ingredients: " + e.getMessage());
		}
	}
	
	/**
	 * Получить теги рецепта из базы данных
	 */
	private CachedRowSet queryTagsFromDBByRec(int recipeId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_RECIPE_TAGS)) {
			stmt.setInt(1, recipeId);
			CachedRowSet res = m_factory.createCachedRowSet();
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get ingredients: " + e.getMessage());
		}
	}
	
	/**
	 * Запросить рецепты из базы данных по условиям
	 */
	private CachedRowSet queryRecsFromDBUndConds(int count, int offset,
			Set<Integer> tagsInc, Set<Integer> tagsExc,
			Set<Integer> ingsInc, Set<Integer> ingsExc, 
			String token, int userId, boolean doTempered) throws DBException {
		String queryString = QUERY_GET_RECIPES_UNDER_CONDITIONS.formatted(
				StringUtils.repeat("?", ", ", tagsInc.size()), 
				StringUtils.repeat("?", ", ", tagsExc.size()), 
				StringUtils.repeat("?", ", ", ingsInc.size()), 
				StringUtils.repeat("?", ", ", ingsExc.size()),
				doTempered ? "AND ttr.token IS NULL AND ttr.tempered_datetime IS NULL" : "");
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(queryString)) {
			return prepRecStmt(count, offset, tagsInc, tagsExc, ingsInc, ingsExc, token, userId, stmt);
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipes: " + e.getMessage());
		}
	}
	
	/**
	 * Выполнить запрос с предварительной вставкой данных и вернуть результат
	 */
	private CachedRowSet prepRecStmt(int count, int offset,
			Set<Integer> tagsInc, Set<Integer> tagsExc,
			Set<Integer> ingsInc, Set<Integer> ingsExc,
			String token, int userId, PreparedStatement stmt) throws SQLException {
		int index = 1;
		stmt.setString(index++, token);
		stmt.setInt(index++, userId);
		for (int number : tagsInc) {
			stmt.setInt(index++, number);
		}
		stmt.setInt(index++, tagsInc.size());
		for (int number : tagsExc) {
			stmt.setInt(index++, number);
		}
		for (int number : ingsInc) {
			stmt.setInt(index++, number);
		};
		stmt.setInt(index++, ingsInc.size());
		for (int number : ingsExc) {
			stmt.setInt(index++, number);
		}
		stmt.setInt(index++, count);
		stmt.setInt(index++, offset);
		CachedRowSet res = m_factory.createCachedRowSet();
		res.populate(stmt.executeQuery());
		return res;
	}
	
	/**
	 * Получить все ингредиенты из базы данных
	 */
	private CachedRowSet queryAllIngsFromDB() throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_ALL_INGREDIENTS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить все теги из базы данных
	 */
	private CachedRowSet queryAllTagsFromDB() throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_ALL_TAGS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}

	/**
	 * Получить рационы пользователя
	 */
	private CachedRowSet queryAllDietsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_DIETS_NAMES)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить рацион пользователя по идентификатору
	 */
	private CachedRowSet queryDietFromDB(int userId, int dietId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_DIETS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			stmt.setInt(2, dietId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	private int queryCreateUserDiet(int dietId, int userId, String name, 
			int daysCount, String mealsNames) throws DBException {
		try {
			Connection conn = m_dataSource.getConnection();
			conn.setAutoCommit(false);
			try (PreparedStatement stmtUpd = conn.prepareStatement(QUERY_CREATE_DIET);
					PreparedStatement stmtDel = conn.prepareStatement(QUERY_DELETE_DIET_OVERFLOW_RECIPES)) {
				if (dietId <= 0) {
					stmtUpd.setNull(1, Types.INTEGER);
				} else {
					stmtUpd.setInt(1, dietId);
				}
				stmtUpd.setInt(2, userId);
				stmtUpd.setString(3, name);
				stmtUpd.setInt(4, daysCount);
				stmtUpd.setString(5, mealsNames);
				
				int affectedRows = stmtUpd.executeUpdate();
				int newId = 0;
			    if (affectedRows > 0) {
			    	if (dietId <= 0) {
				        ResultSet rs = stmtUpd.getGeneratedKeys();
			            if (rs.next()) {
			                newId = rs.getInt(1);
			            }
						stmtDel.setNull(1, Types.INTEGER);
			    	} else {
				    	newId = dietId;
						stmtDel.setInt(1, dietId);			    		
			    	}
					stmtDel.setInt(2, userId);
					stmtDel.setInt(3, daysCount);
					stmtDel.executeUpdate();
			    }
			    
			    conn.commit();
		    	return newId;
			} catch (SQLException e) {
				throw new DBException("Couldn't get recipe: " + e.getMessage());
			} finally {
				conn.setAutoCommit(true);
			}
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());			
		}
	}

	private boolean queryDeleteUserDiet(int userId, int dietId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_DELETE_DIET)) {
			stmt.setInt(1, dietId);
			stmt.setInt(2, userId);
			return stmt.executeUpdate() != 0;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить количество дней в рационе
	 * @throws DBException 
	 */
	private int queryDietDaysCountFromDB(int userId, int dietId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_DIET_DAYS_COUNT)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, dietId);
			stmt.setInt(2, userId);
			res.populate(stmt.executeQuery());
			if (res.next()) {
				return res.getInt("days_count");
			}
			return 0;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}

	/**
	 * Обновить названия приёмов пищи пользователя
	 */
	private void queryUpdateMealsNamesInDB(int dietId, 
			List<String> mealsNames) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_UPDATE_MEALS_NAMES)) {
			String newMealsNames = StringUtils.join(mealsNames, ',');
			stmt.setString(1, newMealsNames);
			stmt.setInt(2, dietId);;
			stmt.setString(3, newMealsNames);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}

	/**
	 * Удалить рецепты из рационов пользователя
	 */
	private void queryDeleteDietRecipesFromDB(DietUpdate deleteRecipe) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_DELETE_DIET_RECIPES)) {
			stmt.setInt(1, deleteRecipe.dietId());
			stmt.setInt(2, deleteRecipe.dayNumber());
			stmt.setString(3, deleteRecipe.mealName());
			stmt.setInt(4, deleteRecipe.recipeId());
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Вставить рецепты в рационы пользователя
	 */
	private void queryInsertDietRecipesToDB(DietUpdate insertRecipe) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_INSERT_DIET_RECIPES)) {
			stmt.setInt(1, insertRecipe.dietId());
			stmt.setInt(2, insertRecipe.dayNumber());
			stmt.setString(3, insertRecipe.mealName());
			stmt.setInt(4, insertRecipe.recipeId());
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить идентификатор пользователя по токену из базы данных
	 */
	private CachedRowSet queryCheckTokenFromDB(String token) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USER_BY_TOKEN)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setString(1, token);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Добавить токен пользователя в базу данных
	 */
	private void queryAddTokenToDB(String token, int userId, int livingTimeSeconds) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(
						QUERY_ADD_TOKEN.formatted(livingTimeSeconds))) {
			stmt.setString(1, token);
			stmt.setInt(2, userId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Удалить токен пользователя из базы данных
	 */
	private void queryRemoveTokenFromDB(String token) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_REMOVE_TOKEN)) {
			stmt.setString(1, token);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Попытаться добавить нового пользователя и вернуть успешность добавления
	 */
	private boolean queryAddUserToDB(String login, String passwordHash) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_ADD_USER)) {
			stmt.setString(1, login);
			stmt.setString(2, passwordHash);
			return stmt.executeUpdate() != 0;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить профиль из базы данных
	 */
	private CachedRowSet queryGetProfileFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_PROFILE)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Обновить профиль в базе данных
	 */
	private void queryUpdateProfileInDB(int userId, String name, 
			String birthdate, boolean sex, int height, 
			int weight, String email) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_UPDATE_PROFILE)) {
			stmt.setString(1, name);
			stmt.setString(2, birthdate);
			stmt.setInt(3, sex ? 1 : 0);
			stmt.setInt(4, height);
			stmt.setInt(5, weight);
			stmt.setString(6, email);
			stmt.setInt(7,  userId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить идентификатор и хеш пароля пользователя
	 */
	private CachedRowSet queryIdPassFromDB(String login) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USER_ID_PASS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setString(1, login);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить избранные рецепты пользователя из базы данных
	 */
	private CachedRowSet queryFavoritesFromDB(int limit, int offset, int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USER_FAVORITES)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			stmt.setInt(2, limit);
			stmt.setInt(3, offset);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}

	/**
	 * Добавить рецепт в избранные для пользователя в базу данных
	 */
	private void queryAddFavoriteToDB(int userId, int recipeId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_ADD_USER_FAVORITE)) {
			stmt.setInt(1, userId);
			stmt.setInt(2, recipeId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Удалить рецепт из избранных для пользователя из базы данных
	 */
	private void queryRemoveFavoriteFromDB(int userId, int recipeId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_REMOVE_USER_FAVORITE)) {
			stmt.setInt(1, userId);
			stmt.setInt(2, recipeId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Добавить рецепт в заглушённые для пользователя в базу данных
	 */
	private void queryAddTemperedToDB(String token, int recipeId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_ADD_RECIPE_TEMPERED)) {
			stmt.setString(1, token);
			stmt.setInt(2, recipeId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Сбросить заглушённые рецепты для пользователя в базе данных
	 */
	private void queryResetTemperedFromDB(String token) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_RESET_TOKEN_TEMPERED)) {
			stmt.setString(1, token);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить теги, исключённые пользователем, из базы данных
	 */
	private CachedRowSet queryUsersExcTagsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USERS_EXC_TAGS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить ингредиенты, исключённые пользователем, из базы данных
	 */
	private CachedRowSet queryUsersExcIngsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USERS_EXC_INGREDIENTS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить теги, исключённые пользователем, из базы данных
	 */
	private CachedRowSet queryUsersIncTagsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USERS_INC_TAGS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Получить ингредиенты, исключённые пользователем, из базы данных
	 */
	private CachedRowSet queryUsersIncIngsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USERS_INC_INGREDIENTS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Удалить теги, исключённые пользователем, из базы данных
	 */
	private void queryDeleteUserExcTagsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_DELETE_USERS_EXC_TAGS)) {
			stmt.setInt(1, userId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Удалить ингредиенты, исключённые пользователем, из базы данных
	 */
	private void queryDeleteUserExcIngsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_DELETE_USERS_EXC_INGS)) {
			stmt.setInt(1, userId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Удалить теги, исключённые пользователем, из базы данных
	 */
	private void queryDeleteUserIncTagsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_DELETE_USERS_INC_TAGS)) {
			stmt.setInt(1, userId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Удалить ингредиенты, исключённые пользователем, из базы данных
	 */
	private void queryDeleteUserIncIngsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_DELETE_USERS_INC_INGS)) {
			stmt.setInt(1, userId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Обновить теги, исключённые пользователем, в базе данных
	 */
	private void queryUpdateUserExcTagsInDB(int userId, Set<FoodTag> excTags) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(
						QUERY_SET_USERS_EXC_TAGS.formatted(
								StringUtils.repeat("(?, ?)", ", ", excTags.size())))) {
			int index = 1;
			for (int excTagId : (excTags.stream().map(tag -> tag.id()).toList())) {
				stmt.setInt(index++, userId);
				stmt.setInt(index++, excTagId);
			}
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Обновить ингредиенты, исключённые пользователем, в базе данных
	 */
	private void queryUpdateUserExcIngsInDB(int userId, Set<FoodTag> excIngs) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(
						QUERY_SET_USERS_EXC_INGREDIENTS.formatted(
								StringUtils.repeat("(?, ?)", ", ", excIngs.size())))) {
			int index = 1;
			for (int excTagId : (excIngs.stream().map(tag -> tag.id()).toList())) {
				stmt.setInt(index++, userId);
				stmt.setInt(index++, excTagId);
			}
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Обновить теги, исключённые пользователем, в базе данных
	 */
	private void queryUpdateUserIncTagsInDB(int userId, Set<FoodTag> incTags) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(
						QUERY_SET_USERS_INC_TAGS.formatted(
								StringUtils.repeat("(?, ?)", ", ", incTags.size())))) {
			int index = 1;
			for (int excTagId : (incTags.stream().map(tag -> tag.id()).toList())) {
				stmt.setInt(index++, userId);
				stmt.setInt(index++, excTagId);
			}
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Обновить ингредиенты, исключённые пользователем, в базе данных
	 */
	private void queryUpdateUserIncIngsInDB(int userId, Set<FoodTag> incIngs) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(
						QUERY_SET_USERS_INC_INGREDIENTS.formatted(
								StringUtils.repeat("(?, ?)", ", ", incIngs.size())))) {
			int index = 1;
			for (int excTagId : (incIngs.stream().map(tag -> tag.id()).toList())) {
				stmt.setInt(index++, userId);
				stmt.setInt(index++, excTagId);
			}
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
}