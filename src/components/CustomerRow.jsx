// src/components/CustomerRow.jsx
import React from 'react';

export default function CustomerRow({ index, style, data }) {
  // data.getCustomerByIndex is a function passed via itemData
  const customer = data.getCustomerByIndex(index);

  return (
    <div className="row" style={style} data-index={index}>
      <div className="cell checkbox-cell">
        <input type="checkbox" />
      </div>

      <div className="cell customer-cell">
        <div className="avatar">{customer.avatar}</div>
        <div className="customer-info">
          <div className="customer-name">{customer.name}</div>
          <div className="customer-phone">{customer.phone}</div>
        </div>
      </div>

      <div className="cell score-cell">
        <span className="score-badge">{customer.score}</span>
      </div>

      <div className="cell email-cell">{customer.email}</div>

      <div className="cell date-cell">
        {new Date(customer.lastMessageAt).toLocaleString()}
      </div>

      <div className="cell addedby-cell">{customer.addedBy}</div>
    </div>
  );
}
