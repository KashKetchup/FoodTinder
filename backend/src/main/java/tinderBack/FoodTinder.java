package tinderBack;

import java.util.Set;

import org.apache.commons.lang3.tuple.Pair;

import java.io.UnsupportedEncodingException;
import java.math.BigInteger;
import java.security.MessageDigest;
import java.util.List;
import database.*;

import java.security.NoSuchAlgorithmException;


public class FoodTinder {

    private static final int OFFSET_SECONDS = 60 * 60;
    private final DatabaseService m_dbService;
    private final ChallengePool m_challengePool;

    public FoodTinder(DatabaseService dbService, ChallengePool pool) {
        m_challengePool = pool;
        m_dbService = dbService;
    }

    public List<Ingredient> getAllIngredients() throws FTException {
        try {
            return m_dbService.getAllIngredients();
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
        
    }

    public List<FoodTag> getAllTags() throws FTException {
        try {
            return m_dbService.getAllTags();
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }



    public List<Recipe> findRecomendRecipes (
        Set<Integer> includedTags, Set<Integer> excludedTags,
        Set<Integer> includedIngr, Set<Integer> excludedIngr,
        String token) throws FTException {
        try {
            int uid = m_dbService.checkToken(token);
            return m_dbService.getRecipesByTags
            (
                5, 
                includedTags, excludedTags, 
                includedIngr, excludedIngr,
                uid
            );
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }  
    }

    public Recipe getRecipe(String token, int id) throws FTException {
        try {
            int uid = m_dbService.checkToken(token);
            return m_dbService.getRecipe(id, uid);

            //DBException
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

   


//=========================================<Login and Register>======================================

    public String getSalt() throws FTException {
    	//TODO
    	return "abracadabra";
//        try {
//            return m_dbService.getSalt();
//        } catch (DBException dbe) {
//            throw new FTException(dbe.getMessage());
//        }
    }

    public String getChallenge() {
        return m_challengePool.getChallenge();
    }

    public int addUserQuery(String login, String password) throws FTException {
        try {
            if (m_dbService.addUser(login, password)) {
                return 1;
            } else { 
                return 0; 
            }
            
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

     public Profile getProfile(String token) throws FTException {
        try {
            int uid = m_dbService.checkToken(token);
            if (uid != 0) {
                Profile profile = m_dbService.getProfile(uid);
                return profile;
            } else {
                return null;
            }
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }
    
    public boolean checkPass(String login, String h_password, 
        String s_challenge, String c_challenge) 
        throws FTException, NoSuchAlgorithmException, UnsupportedEncodingException {
        try {
            if (m_challengePool.checkChallenge(s_challenge)) {
                Pair<Integer, String> pair = m_dbService.getIdPassByLogin(login);
                if (pair == null) {
                	return false;
                }
                int uid = pair.getLeft();
                String passHash = pair.getRight();

                String s_password = passHash + c_challenge + s_challenge;
                        
                MessageDigest messageDigest = MessageDigest.getInstance("SHA-256");
                byte[] server_hash = messageDigest.digest(s_password.getBytes("UTF-8"));

                String hex_hash = String.format("%064x", new BigInteger(1, server_hash));
                        //Можем хранить как Хекс или как массив байт, и сравнивать тоже
                if (hex_hash.equals(h_password)) {
                    m_dbService.addToken(hex_hash, uid, OFFSET_SECONDS);
                    return true;
                } else {
                    return false;
                }
            }
            return false;
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }
    
    public boolean logout(String token) throws FTException {
		try {
			m_dbService.removeToken(token);
			return true;
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}
    
    public int getTokenLifeTime() {
    	return OFFSET_SECONDS;
    }

    public boolean updateProfile(String token, Profile updateProfile) throws FTException {
        try {
            int uid = m_dbService.checkToken(token);
            if (uid != 0) {
                m_dbService.updateProfile(uid, updateProfile);
                return true;
            } else {
                return false;
            }
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

    public List<Recipe> getFavorite(String token) throws FTException, TokenAccessException {
        try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            List<Recipe> favoriteRecipes = m_dbService.getFavorites(uid);
            return favoriteRecipes;
        
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
    }

    public boolean likeRecipe(String token, int recipeId) 
    throws FTException, TokenAccessException {
        try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.addFavorite(uid, recipeId);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public boolean unlikeRecipe(String token, int recipeId) 
    throws FTException, TokenAccessException {
        try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.removeFavorite(uid, recipeId);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public boolean temperRecipe(String token, int recipeId) 
    throws FTException, TokenAccessException {
        try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.addTempered(uid, recipeId);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public boolean untemperRecipes(String token) 
    throws FTException, TokenAccessException {
//        try {
//            Integer uid = m_dbService.checkToken(token);
//            if (uid.equals(null)) {
//                throw new TokenAccessException("Uncorrect token");
//            }
//            m_dbService.resetTempered(uid);
//            return true;
//        } catch (DBException dbe) {
//            return false;
//        }
    	//TODO
    	return true;
    }

    public List<String> getMealsNames(String token) throws TokenAccessException, FTException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            List<String> mealsNames = m_dbService.getUserMealsNames(uid);
            return mealsNames;
        
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}
    
	public List<Period> getPeriods(String token) throws TokenAccessException, FTException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            List<Period> periods = m_dbService.getUserPeriods(uid);
            return periods;
        
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}

	public boolean updatePeriods(String token, List<String> newMealsNames, 
			PeriodUpdate periodUpdate, boolean isDelete) throws TokenAccessException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            m_dbService.setUserPeriods(uid, newMealsNames, periodUpdate, isDelete);
            return true;
        } catch (DBException dbe) {
            return false;
        }
	}
}