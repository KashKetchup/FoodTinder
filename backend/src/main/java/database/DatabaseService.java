package database;

import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import javax.sql.rowset.CachedRowSet;
import javax.sql.rowset.RowSetFactory;
import javax.sql.rowset.RowSetProvider;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.lang3.tuple.Pair;
import org.apache.tomcat.jdbc.pool.DataSource;
import org.apache.tomcat.jdbc.pool.PoolProperties;

import tinderBack.Diet;
import tinderBack.FoodTag;
import tinderBack.Ingredient;
import tinderBack.Period;
import tinderBack.PeriodUpdate;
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
			FROM recipes r 
				INNER JOIN recipes_ingredients ri ON ri.recipe_id = r.id
				INNER JOIN ingredients i ON i.id = ri.ingredient_id 
			GROUP BY r.id
			HAVING r.id = ?;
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
			FROM recipes r 
				INNER JOIN recipes_tags rt ON r.id = rt.recipe_id 
				INNER JOIN recipes_ingredients ri ON r.id = ri.recipe_id 
				INNER JOIN ingredients i ON i.id = ri.ingredient_id
			GROUP BY r.id 
			HAVING COUNT(DISTINCT IIF(rt.tag_id IN (%s), rt.tag_id, NULL)) = ? 
				AND COUNT(DISTINCT IIF(rt.tag_id IN (%s), rt.tag_id, NULL)) = 0 
				AND COUNT(DISTINCT IIF(ri.ingredient_id IN (%s), ri.ingredient_id, NULL)) = ?
				AND COUNT(DISTINCT IIF(ri.ingredient_id IN (%s), ri.ingredient_id, NULL)) = 0 
			ORDER BY r.id ASC
			LIMIT ? OFFSET ?;
			""";
	
	/**
	 * Запрос получения всех ингредиентов
	 */
	private static final String QUERY_GET_ALL_INGREDIENTS = 
			"""
			SELECT * 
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
	 * Запрос получения имён приёмов пищи
	 */
	private static final String QUERY_GET_MEALS_NAMES = """
			SELECT meals_names
			FROM users_meals_names
			WHERE user_id = ?;
			""";

	/**
	 * Запрос получения пользователя по токену
	 */
	private static final String QUERY_GET_USER_BY_TOKEN = """
			SELECT user_id
			FROM tokens
			WHERE token = ?
				AND expiration_date > datetime('now');
			""";

	/**
	 * Запрос получения избранных рецептов пользователя
	 */
	private static final String QUERY_GET_USER_FAVORITES = """
			SELECT r.*
			FROM recipes r
				INNER JOIN favorites_users_recipes fur ON fur.recipe_id = r.id
			WHERE fur.user_id = ?;
			""";

	/**
	 * Запрос добавления рецепта в избранные пользователя
	 */
	private static final String QUERY_ADD_USER_FAVORITE = """
			IF NOT EXISTS (
				SELECT *
				FROM favorites_users_recipes
				WHERE user_id = ?
					AND recipe_id = ?)
			INSERT INTO favorites_users_recipes(user_id, recipe_id)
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
	private static final String QUERY_ADD_USER_TEMPERED = """
			INSERT INTO tempered_users_recipes(user_id, recipe_id, tempered_datetime)
			VALUES (?, ?, datetime('now'));
			""";

	/**
	 * Запрос добавления пользователя
	 */
	private static final String QUERY_ADD_USER = """
			IF NOT EXISTS (
				SELECT * 
				FROM users
				WHERE login = ?
			)
			INSERT INTO users(login, pass_hash)
			VALUES (?, ?);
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
			VALUES (?, ?, datetime('now', '? seconds');
			""";

	/**
	 * Запрос обновления имён приёмов пищи
	 */
	private static final String QUERY_UPDATE_MEALS_NAMES = """
			IF (SELECT meals_names
				FROM users_meals_names
				WHERE user_id = ?) != ?
			UPDATE users_meals_names
			SET meals_names = ?
			WHERE user_id = ?; 
			""";

	/**
	 * Запрос вставки тегов в рацион пользователя
	 */
	private static final String QUERY_INSERT_DIET_RECIPES = """
			INSERT INTO users_periods(user_id, period_number, day_number, meal_name, recipe_id)
			VALUES %s;
			""";
	
	/**
	 * Запрос удаления тегов из рационов пользователя
	 */
	private static final String QUERY_DELETE_DIET_RECIPES = """
			DELETE FROM users_periods
			WHERE %s;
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

	private static final String QUERY_GET_PERIODS = """
			SELECT up.*
				,r.*
			FROM users_periods up
				INNER JOIN recipes r ON r.id = up.recipe_id
			WHERE up.user_id = ?
			ORDER BY period_number
				,day_number
				,meal_name;
			""";
	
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
	public Recipe getRecipe(int recipeId) throws DBException {
		CachedRowSet res = queryRecFromDB(recipeId);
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
			Set<Integer> ingredientsIdsInclude, Set<Integer> ingredientsIdsExclude) throws DBException {
		CachedRowSet res = queryRecsFromDBUndConds(count, offset, 
				tagsIdsInclude, tagsIdsExclude, 
				ingredientsIdsInclude, ingredientsIdsExclude);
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
	 * Получить список рецептов, соответствующих условиям
	 * @param count максимальное количество
	 * @param tagsIdsInclude идентификаторы тегов, которыми должны обладать рецепты
	 * @param tagsIdsExclude идентификаторы тегов, которыми не должны обладать рецепты
	 * @param ingredientsIdsInclude идентификаторы ингредиентов, которые должны быть в рецептах
	 * @param ingredientsIdsExclude идентификаторы ингредиентов, которых не должно быть в рецептах
	 * @return неизменяемый список экземпляров Recipe, если их нет, то пустой список
	 * @throws DBException если произошла ошибка при работе с базой данных
	 * @see Recipe
	 */
	public List<Recipe> getRecipesByTags(int count,
			Set<Integer> tagsIdsInclude, Set<Integer> tagsIdsExclude,
			Set<Integer> ingredientsIdsInclude, Set<Integer> ingredientsIdsExclude) throws DBException {
		return getRecipesByTagsWithOffset(count, 0, 
				tagsIdsInclude, tagsIdsExclude, 
				ingredientsIdsInclude, ingredientsIdsExclude);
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
	 * Получить список названий приёмов пищи для пользователя
	 * @param userId
	 * @return
	 * @throws DBException
	 */
	public List<String> getUserMealsNames(int userId) throws DBException {
		CachedRowSet res = queryMealsNamesFromDB(userId);
		try {
			if (res.next()) {
				return List.of(res.getString("meals_names").split(","));
			}
			return List.of();
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}

	/**
	 * Получить рационы пользователя
	 * @param userId
	 * @return
	 * @throws DBException 
	 */
	public List<Period> getUserPeriods(int userId) throws DBException {
		CachedRowSet res = queryPeriodsFromDB(userId);
		try {
			List<Period> periods = new ArrayList<Period>();
			periods.add(new Period("day", "1 день", new Diet[1]));
			periods.add(new Period("three", "3 дня", new Diet[3]));
			periods.add(new Period("week", "7 дней", new Diet[7]));
			Diet curDiet;
			List<Recipe> curRecipes;
			while (res.next()) {
				int period = res.getInt("period_number");
				int day = res.getInt("day_number");
				String mealName = res.getString("meal_name");
				curDiet = periods.get(period).dayDiets()[day];
				if (curDiet == null) {
					curDiet = new Diet(new HashMap<String, List<Recipe>>());
					periods.get(period).dayDiets()[day] = curDiet;
				}
				curRecipes = curDiet.dayDiet().get(mealName);
				if (curRecipes == null) {
					curRecipes = new ArrayList<Recipe>();
					curDiet.dayDiet().put(mealName, curRecipes);
				}
				curRecipes.add(getRecipeFromResult(res));
			}
			return List.copyOf(periods);
		} catch (SQLException e) {
			throw new DBException("Error during data reading: " + e.getMessage());
		}
	}
	
	/**
	 * Изменить рационы пользователя
	 * @param userId
	 * @param mealsNames
	 * @param deleteRecipes
	 * @param insertRecipes
	 * @throws DBException
	 */
	public void setUserPeriods(int userId, List<String> mealsNames,
			List<PeriodUpdate> deleteRecipes, 
			List<PeriodUpdate> insertRecipes) throws DBException {
		queryUpdateMealsNamesInDB(userId, mealsNames);
		if (deleteRecipes.size() > 0) {
			queryDeleteDietRecipesFromDB(userId, deleteRecipes);
		}
		if (insertRecipes.size() > 0) {
			queryInsertDietRecipesToDB(userId, insertRecipes);
		}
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
	 * По логину возвращает профиль пользователя
	 */
	public Profile getProfile(int userId) throws DBException {
		//TODO
		return null;
	}

	/**
	 * По логину обновляет запись профиля в бд, по тз в newProfile - все поля заполнены, обновлёнными или старыми данными соответственно
	 */
	public void updateProfile(int userId, Profile newProfile) throws DBException {
		//TODO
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
	public List<Recipe> getFavorites(int userId) throws DBException {
		CachedRowSet res = queryFavoritesFromDB(userId);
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
	public void addTempered(int userId, int recipeId) throws DBException {
		queryAddTemperedToDB(userId, recipeId);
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
				res.getInt("difficulty"));
	}
	
	private Ingredient getIngredientFromResult(CachedRowSet res) throws SQLException, DBException {
		return new Ingredient(res.getInt("id"),
				res.getString("name"),
				res.getString("measure"));
	}
	
	private FoodTag getTagFromResult(CachedRowSet res) throws SQLException, DBException {
		return new FoodTag(res.getInt("id"),
				res.getString("name"));
	}
	
	/**
	 * Получить рецепт из базы данных
	 */
	private CachedRowSet queryRecFromDB(int recipeId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_RECIPE)) {
			stmt.setInt(1, recipeId);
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
			Set<Integer> ingsInc, Set<Integer> ingsExc) throws DBException {
		String queryString = QUERY_GET_RECIPES_UNDER_CONDITIONS.formatted(
				StringUtils.repeat("?", ", ", tagsInc.size()), 
				StringUtils.repeat("?", ", ", tagsExc.size()), 
				StringUtils.repeat("?", ", ", ingsInc.size()), 
				StringUtils.repeat("?", ", ", ingsExc.size()));
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(queryString)) {
			return prepRecStmt(count, offset, tagsInc, tagsExc, ingsInc, ingsExc, stmt);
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
			PreparedStatement stmt) throws SQLException {
		int index = 1;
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
		stmt.setInt(index, offset);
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
	 * Получить названия приёмов пищи для пользователя из базы данных
	 */
	private CachedRowSet queryMealsNamesFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_MEALS_NAMES)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}

	/**
	 * Получить рационы пользователя
	 */
	private CachedRowSet queryPeriodsFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_PERIODS)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
			res.populate(stmt.executeQuery());
			return res;
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}

	/**
	 * Обновить названия приёмов пищи пользователя
	 */
	private void queryUpdateMealsNamesInDB(int userId, List<String> mealsNames) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_UPDATE_MEALS_NAMES)) {
			String newMealsNames = StringUtils.join(mealsNames, ',');
			stmt.setInt(1, userId);
			stmt.setString(2, newMealsNames);
			stmt.setString(3, newMealsNames);
			stmt.setInt(4, userId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}

	/**
	 * Удалить рецепты из рационов пользователя
	 */
	private void queryDeleteDietRecipesFromDB(int userId, List<PeriodUpdate> deleteRecipes) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(
						QUERY_DELETE_DIET_RECIPES.formatted(StringUtils.repeat(
								"""
								(user_id = ?
								AND period_number = ? 
								AND day_number = ? 
								AND meal_name = ? 
								AND recipe_id = ?)
								""", " OR ", deleteRecipes.size())))) {
			int index = 0;
			for (PeriodUpdate pUpdate : deleteRecipes) {
				stmt.setInt(index++, userId);
				stmt.setInt(index++, pUpdate.period());
				stmt.setInt(index++, pUpdate.day());
				stmt.setString(index++, pUpdate.mealName());
				stmt.setInt(index++, pUpdate.recipeId());
			}
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
	
	/**
	 * Вставить рецепты в рационы пользователя
	 */
	private void queryInsertDietRecipesToDB(int userId, List<PeriodUpdate> insertRecipes) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_INSERT_DIET_RECIPES.formatted(
						StringUtils.repeat("(?, ?, ?, ?, ?)", ",", insertRecipes.size())))) {
			int index = 0;
			for (PeriodUpdate pUpdate : insertRecipes) {
				stmt.setInt(index++, userId);
				stmt.setInt(index++, pUpdate.period());
				stmt.setInt(index++, pUpdate.day());
				stmt.setString(index++, pUpdate.mealName());
				stmt.setInt(index++, pUpdate.recipeId());
			}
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
				PreparedStatement stmt = conn.prepareStatement(QUERY_ADD_TOKEN)) {
			stmt.setString(1, token);
			stmt.setInt(2, userId);
			stmt.setInt(3, livingTimeSeconds);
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
			stmt.setString(2, login);
			stmt.setString(3, passwordHash);
			return stmt.executeUpdate() != 0;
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
	private CachedRowSet queryFavoritesFromDB(int userId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_GET_USER_FAVORITES)) {
			CachedRowSet res = m_factory.createCachedRowSet();
			stmt.setInt(1, userId);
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
			stmt.setInt(3, userId);
			stmt.setInt(4, recipeId);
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
	private void queryAddTemperedToDB(int userId, int recipeId) throws DBException {
		try (Connection conn = m_dataSource.getConnection();
				PreparedStatement stmt = conn.prepareStatement(QUERY_ADD_USER_TEMPERED)) {
			stmt.setInt(1, userId);
			stmt.setInt(2, recipeId);
			stmt.executeUpdate();
		} catch (SQLException e) {
			throw new DBException("Couldn't get recipe: " + e.getMessage());
		}
	}
}