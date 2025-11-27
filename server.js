const express = require('express');

const app = express();
const PORT = 3000;


app.use(express.json());

const saveOrderToDB = (processedOrder) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!processedOrder.courier) return reject(new Error('No courier assigned'));
      console.log('DB Save Success:', processedOrder.id);
      resolve({ success: true, db_id: Math.floor(Math.random() * 1000) });
    }, 300);
  });
};


const validateApiKey = (req, res, next) => {
  const headerKey = req.header('x-delivery-key');
  if (headerKey !== 'DELIVERYAPP_SECURE') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

const determineCourier = (weight) => {
  if (weight < 2000) return 'Royal Mail';
  if (weight < 10000) return 'DPD';
  return 'Freight';
};

app.post('/webhook/order', validateApiKey, async (req, res) => {
  try {
    const orderData = req.body;
    if (!orderData || !Array.isArray(orderData.line_items)) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const totalWeight = orderData.line_items.reduce((sum, item) => {
      const grams = Number(item?.grams) || 0;
      const quantity = Number(item?.quantity) || 0;
      return sum + grams * quantity;
    }, 0);

    const courier = determineCourier(totalWeight);

    const processedOrder = {
      id: orderData.id,
      customer_email: orderData.email,
      total_weight: totalWeight,
      courier,
      timestamp: new Date().toISOString(),
    };

    const dbResult = await saveOrderToDB(processedOrder);

    res.status(200).json({
      ...processedOrder,
      db_id: dbResult.db_id,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});


app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

