import redisClient from "../config/redis.js";

export function cacheMiddleware(duration = 60) {
  return async (req, res, next) => {
    try {
      const key = `cache:${req.originalUrl}`;

      // Check Redis Cache
      const cachedData = await redisClient.get(key);

      if (cachedData) {
        console.log("Cache HIT:", key);

        return res.status(200).json({
          source: "Redis Cache",
          data: JSON.parse(cachedData),
        });
      }

      console.log("Cache MISS:", key);

      // Save original res.json method
      const originalJson = res.json.bind(res);

      // Override res.json
      res.json = (data) => {
        // Cache successful responses
        if (res.statusCode === 200) {
          redisClient
            .set(key, JSON.stringify(data), {
              EX: duration,
            })
            .catch((err) => {
              console.error("Cache Save Error:", err);
            });
        }

        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error("Cache Middleware Error:", error);

      next();
    }
  };
}
