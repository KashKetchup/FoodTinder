package tinderBack;

import java.util.Set;

import org.apache.commons.lang3.tuple.Pair;

import java.io.UnsupportedEncodingException;
import java.math.BigInteger;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.List;
import database.*;

import java.security.NoSuchAlgorithmException;


public class FoodTinder {

    private static final int OFFSET_SECONDS = 24 * 60 * 60;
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

    public List<Recipe> findRecomendRecipes (int offset,
        Set<Integer> includedTags, Set<Integer> excludedTags,
        Set<Integer> includedIngr, Set<Integer> excludedIngr,
        String token, boolean doTempered) throws FTException {
        try {
            int uid = m_dbService.checkToken(token);
            Set<Integer> allExcludedTags = new HashSet<Integer>(excludedTags);
            Set<Integer> allExcludedIngr = new HashSet<Integer>(excludedIngr);
            if (uid != 0) {
            	allExcludedTags.addAll(m_dbService.getUsersExcludedTags(uid)
            			.stream().map(tag -> tag.id()).toList());
            	allExcludedIngr.addAll(m_dbService.getUsersExcludedIngredients(uid)
            			.stream().map(ingredient -> ingredient.id()).toList());
            }
            return m_dbService.getRecipesByTagsWithOffset
            (
                5, offset, 
                includedTags, Set.copyOf(allExcludedTags), 
                includedIngr, Set.copyOf(allExcludedIngr),
                token, uid, doTempered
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

    public List<Recipe> getFavorite(String token, int offset) throws FTException, TokenAccessException {
        try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            List<Recipe> favoriteRecipes = m_dbService.getFavorites(5, offset, uid);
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
    throws FTException {
        try {
            m_dbService.addTempered(token, recipeId);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public boolean untemperRecipes(String token) 
    throws FTException{
        try {
            m_dbService.resetTempered(token);
            return true;
        } catch (DBException dbe) {
            return false;
        }
    }

    public List<DietInfo> getDietsInfo(String token) throws TokenAccessException, FTException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            return m_dbService.getUserDiets(uid);
        
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}
    
	public Diet getDiet(String token, int dietId) throws TokenAccessException, FTException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            return m_dbService.getDiet(uid, dietId);
        
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}

	public boolean updateDiet(String token, List<String> newMealsNames, 
			DietUpdate dietUpdate, boolean isDelete) throws TokenAccessException, FTException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            return m_dbService.setUserDiet(uid, newMealsNames, dietUpdate, isDelete);
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}
	
	public int createDiet(String token, int dietId, String name, 
			int daysCount, String mealsNames) throws TokenAccessException, FTException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            return m_dbService.createUserDiet(uid, dietId, name, daysCount, mealsNames);
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}
	
	public boolean deleteDiet(String token, int dietId) throws TokenAccessException, FTException {
		try {
            int uid = m_dbService.checkToken(token);
            if (uid == 0) {
                throw new TokenAccessException("Uncorrect token");
            }
            return m_dbService.deleteUserDiet(uid, dietId);
        } catch (DBException dbe) {
            throw new FTException(dbe.getMessage());
        }
	}
}